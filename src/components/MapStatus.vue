<template>
	<div class="map-status">
		<p
			v-if="state === 'loading'"
			role="status"
		>
			Loading the map&hellip;
		</p>
		<p
			v-else
			role="alert"
		>
			The map could not be loaded. Please check your connection and reload the page.
		</p>
	</div>
</template>

<script setup lang="ts">
/**
 * Placeholder shown in the map frame while POLAR is loading, or if loading failed.
 */
defineProps<{
	state: 'error' | 'loading'
}>()
</script>
