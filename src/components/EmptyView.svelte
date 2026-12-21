<script lang="ts">
	let { size = '6px' }: { size?: string } = $props();
</script>

<div style:font-size={size}>
	<pre>
 __         __    __     ______     ______   
/\ \       /\ "-./  \   /\  ___\   /\  ___\  
\ \ \____  \ \ \-./\ \  \ \___  \  \ \ \____ 
 \ \_____\  \ \_\ \ \_\  \/\_____\  \ \_____\
  \/_____/   \/_/  \/_/   \/_____/   \/_____/
	</pre>
</div>

<style>
	div {
		height: 100%;
		display: flex;
		flex-direction: column;
		justify-content: center;
		align-items: center;
		color: var(--interactive-accent);
		user-select: none;
	}
</style> 
