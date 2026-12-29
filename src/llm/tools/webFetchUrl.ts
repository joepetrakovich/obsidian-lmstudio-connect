// The webFetch tool takes its URL from the model, which may be steered by
// untrusted note or web content. Only allow public http(s) destinations so
// a steered model cannot read loopback/LAN services (the LM Studio server
// itself, router admin pages, cloud metadata endpoints, ...) and relay the
// response. This checks the literal host only: it cannot see DNS answers or
// redirect targets, which Obsidian's requestUrl does not expose.

const BLOCKED_SUFFIXES = [".localhost", ".local", ".internal", ".home.arpa"];

function isPrivateIpv4(octets: number[]): boolean {
	const [a, b] = octets as [number, number, number, number];
	return (
		a === 0 || // "this host" / unspecified
		a === 10 || // private
		a === 127 || // loopback
		(a === 100 && b >= 64 && b <= 127) || // CGNAT shared address space
		(a === 169 && b === 254) || // link-local, incl. cloud metadata
		(a === 172 && b >= 16 && b <= 31) || // private
		(a === 192 && b === 0) || // IETF special registry / TEST-NET-1
		(a === 192 && b === 88) || // deprecated 6to4 relay anycast
		(a === 192 && b === 168) || // private
		(a === 198 && (b === 18 || b === 19)) || // benchmarking
		(a === 198 && b === 51) || // TEST-NET-2
		(a === 203 && b === 0) || // TEST-NET-3
		a >= 224 // multicast and reserved, incl. broadcast
	);
}

function parseIpv4(host: string): number[] | null {
	const parts = host.split(".");
	if (parts.length !== 4 || parts.some((p) => !/^\d+$/.test(p))) return null;
	const octets = parts.map(Number);
	return octets.every((o) => o <= 255) ? octets : null;
}

/** Expands an IPv6 literal (without brackets) to its eight 16-bit groups. */
function parseIpv6(host: string): number[] | null {
	const halves = host.split("::");
	if (halves.length > 2) return null;
	const parse = (s: string): number[] | null => {
		if (s === "") return [];
		const groups = s.split(":").map((g) => (/^[0-9a-f]{1,4}$/.test(g) ? parseInt(g, 16) : NaN));
		return groups.some(Number.isNaN) ? null : groups;
	};
	const head = parse(halves[0] ?? "");
	const tail = halves.length === 2 ? parse(halves[1] ?? "") : [];
	if (!head || !tail) return null;
	if (halves.length === 1) return head.length === 8 ? head : null;
	if (head.length + tail.length > 7) return null;
	return [...head, ...Array.from({ length: 8 - head.length - tail.length }, () => 0), ...tail];
}

function isPrivateIpv6(groups: number[]): boolean {
	const [a, b, c, d, e, f, g, h] = groups as [
		number, number, number, number, number, number, number, number,
	];
	if (groups.every((x) => x === 0)) return true; // :: unspecified
	if (a === 0 && b === 0 && c === 0 && d === 0 && e === 0 && f === 0 && g === 0 && h === 1) {
		return true; // ::1 loopback
	}
	// IPv4-mapped (::ffff:a.b.c.d) and NAT64 (64:ff9b::a.b.c.d) embed an
	// IPv4 address in the last two groups; judge that address instead.
	const mapped = a === 0 && b === 0 && c === 0 && d === 0 && e === 0 && f === 0xffff;
	const nat64 = a === 0x64 && b === 0xff9b && c === 0 && d === 0 && e === 0 && f === 0;
	if (mapped || nat64) return isPrivateIpv4([g >> 8, g & 0xff, h >> 8, h & 0xff]);
	return (
		(a & 0xfe00) === 0xfc00 || // unique local fc00::/7
		(a & 0xffc0) === 0xfe80 || // link-local fe80::/10
		(a & 0xff00) === 0xff00 || // multicast ff00::/8
		(a === 0x2001 && b === 0x0db8) // documentation 2001:db8::/32
	);
}

/**
 * Parses `raw` and returns it only if it is an http(s) URL whose host is
 * not loopback, private, link-local, or otherwise non-public. Throws with
 * a model-readable message otherwise.
 */
export function assertPublicHttpUrl(raw: string): URL {
	let url: URL;
	try {
		url = new URL(raw);
	} catch {
		throw new Error(`Invalid URL: ${raw}`);
	}
	if (url.protocol !== "http:" && url.protocol !== "https:") {
		throw new Error("URL must start with http:// or https://");
	}
	const host = url.hostname.toLowerCase().replace(/\.$/, "");
	const blocked =
		host === "localhost" ||
		BLOCKED_SUFFIXES.some((suffix) => host.endsWith(suffix)) ||
		(host.startsWith("[") && host.endsWith("]")
			? (() => {
					const groups = parseIpv6(host.slice(1, -1));
					return groups === null || isPrivateIpv6(groups);
				})()
			: (() => {
					const octets = parseIpv4(host);
					return octets !== null && isPrivateIpv4(octets);
				})());
	if (blocked) {
		throw new Error(
			`Refusing to fetch ${host}: webFetch only allows public web addresses, not local or private network hosts`,
		);
	}
	return url;
}
