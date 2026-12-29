import assert from "node:assert/strict";
import test from "node:test";
import { assertPublicHttpUrl } from "../src/llm/tools/webFetchUrl.ts";

test("webFetch URL guard refuses local and private hosts", () => {
	for (const raw of [
		"http://localhost:1234/v1/models",
		"http://sub.localhost:8080/",
		"http://printer.local/",
		"http://127.0.0.1:11434/api/tags",
		"http://127.1/admin",
		"http://0x7f000001/",
		"http://2130706433/",
		"http://10.0.0.5/",
		"http://172.16.0.1/",
		"http://172.31.255.255/",
		"http://192.168.1.1/admin",
		"http://169.254.169.254/latest/meta-data/",
		"http://100.64.0.1/",
		"http://0.0.0.0:8080/",
		"http://[::1]:8080/",
		"http://[::]/",
		"http://[fe80::1]/",
		"http://[fd00::1]/",
		"http://[::ffff:127.0.0.1]/",
		"http://[64:ff9b::a9fe:a9fe]/",
	]) {
		assert.throws(() => assertPublicHttpUrl(raw), /only allows public web addresses/, raw);
	}
});

test("webFetch URL guard refuses non-http schemes and invalid URLs", () => {
	assert.throws(() => assertPublicHttpUrl("file:///etc/passwd"), /http/);
	assert.throws(() => assertPublicHttpUrl("not a url"), /Invalid URL/);
});

test("webFetch URL guard allows public hosts", () => {
	for (const raw of [
		"https://example.com/page",
		"http://8.8.8.8/",
		"http://172.32.0.1/",
		"http://192.169.0.1/",
		"http://[2606:4700:4700::1111]/",
		"http://[::ffff:8.8.8.8]/",
	]) {
		assert.equal(assertPublicHttpUrl(raw).href, new URL(raw).href, raw);
	}
});
