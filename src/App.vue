<script setup lang="ts">
import { ref, onMounted } from 'vue';
import TeamList from './components/TeamList.vue';
import { fetchAllTeamsData, type TeamWithPlayers } from './api/nfl';

const CACHE_KEY = 'nfl_roster_cache';
const CACHE_DURATION = 1000 * 60 * 60 * 24; // 1 day in milliseconds

const loading = ref(false);
const teams = ref<TeamWithPlayers[]>([]);

// Load from cache or fetch
async function loadData(forceRefresh = false) {
  loading.value = true;
  
  try {
    if (!forceRefresh) {
      // Try to load from localStorage cache
      const cached = localStorage.getItem(CACHE_KEY);
      if (cached) {
        const { data, timestamp } = JSON.parse(cached);
        const age = Date.now() - timestamp;
        
        if (age < CACHE_DURATION) {
          console.log('Loading from cache (age: ' + Math.round(age / 1000 / 60) + ' minutes)');
          teams.value = data;
          loading.value = false;
          return;
        }
      }
    }
    
    // Fetch fresh data
    console.log('Fetching fresh data from ESPN...');
    const freshData = await fetchAllTeamsData();
    teams.value = freshData;
    
    // Save to cache
    localStorage.setItem(CACHE_KEY, JSON.stringify({
      data: freshData,
      timestamp: Date.now(),
    }));
  } catch (error) {
    console.error('Failed to fetch NFL data:', error);
    alert('Failed to fetch NFL data. Please check the console for details.');
  } finally {
    loading.value = false;
  }
}

async function handleGenerate() {
  await loadData(false);
}

async function handleRefresh() {
  await loadData(true);
}

// Auto-load from cache on mount
onMounted(() => {
  loadData(false);
});
</script>

<template>
  <div v-if="teams.length === 0 && !loading" class="center-screen">
    <button 
      @click="handleGenerate" 
      class="generate-button"
    >
      Generate
    </button>
  </div>
  
  <div v-else-if="loading" class="center-screen">
    <div class="loading">Loading...</div>
  </div>
  
  <TeamList v-else :teams="teams" @refresh="handleRefresh" />
</template>

<style scoped>
.center-screen {
  min-height: 100vh;
  display: grid;
  place-items: center;
  background: linear-gradient(135deg, #475569 0%, #64748b 50%, #10b981 100%);
}

.generate-button {
  font-size: 18px;
  font-weight: 600;
  padding: 16px 48px;
  background: white;
  color: #475569;
  border: none;
  border-radius: 12px;
  cursor: pointer;
  transition: all 0.3s ease;
  box-shadow: 0 8px 16px rgba(0, 0, 0, 0.2);
}

.generate-button:hover {
  transform: translateY(-2px);
  box-shadow: 0 12px 24px rgba(16, 185, 129, 0.4);
  color: #10b981;
}

.loading {
  font-size: 28px;
  font-weight: 700;
  color: white;
  animation: pulse 1.5s ease-in-out infinite;
  text-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
}

@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.6; }
}
</style>
