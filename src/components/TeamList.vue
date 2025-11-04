<script setup lang="ts">
import { ref, computed } from 'vue';
import type { TeamWithPlayers } from '../api/nfl';
import PlayerRow from './PlayerRow.vue';

const props = defineProps<{
  teams: TeamWithPlayers[];
}>();

const emit = defineEmits<{
  refresh: [];
}>();

const hideHealthy = ref(true);
const searchQuery = ref('');
const showDropdown = ref(false);
const expandedTeams = ref<Set<string>>(new Set());

// Search results with team context
const searchResults = computed(() => {
  if (!searchQuery.value.trim()) return [];
  
  const query = searchQuery.value.toLowerCase();
  const results: Array<{ type: 'team' | 'player'; team: TeamWithPlayers; player?: any; match: string }> = [];
  
  for (const team of props.teams) {
    // Search team names
    if (team.name.toLowerCase().includes(query)) {
      results.push({
        type: 'team',
        team,
        match: team.name,
      });
    }
    
    // Search player names
    for (const player of team.players) {
      if (player.name.toLowerCase().includes(query)) {
        results.push({
          type: 'player',
          team,
          player,
          match: `${player.name} (${team.name})`,
        });
      }
    }
  }
  
  return results.slice(0, 10); // Limit to 10 results
});

const filteredTeams = computed(() => {
  let teamsToShow = props.teams;
  
  // Filter by search if a result is selected or query matches
  if (searchQuery.value.trim()) {
    const query = searchQuery.value.toLowerCase();
    teamsToShow = teamsToShow.filter(team => {
      const teamMatches = team.name.toLowerCase().includes(query);
      const playerMatches = team.players.some(p => p.name.toLowerCase().includes(query));
      return teamMatches || playerMatches;
    }).map(team => {
      // If searching, filter players within matching teams
      if (!team.name.toLowerCase().includes(query)) {
        return {
          ...team,
          players: team.players.filter(p => p.name.toLowerCase().includes(query))
        };
      }
      return team;
    });
  }
  
  // Filter by injury status
  if (hideHealthy.value) {
    teamsToShow = teamsToShow.map(team => ({
      ...team,
      players: team.players.filter(player => player.injury !== null)
    })).filter(team => team.players.length > 0);
  }
  
  return teamsToShow;
});

function selectResult(result: any) {
  searchQuery.value = result.match;
  showDropdown.value = false;
}

function clearSearch() {
  searchQuery.value = '';
  showDropdown.value = false;
}

function handleRefresh() {
  emit('refresh');
}

function toggleTeam(teamId: string) {
  if (expandedTeams.value.has(teamId)) {
    expandedTeams.value.delete(teamId);
  } else {
    expandedTeams.value.add(teamId);
  }
}

function isExpanded(teamId: string) {
  return expandedTeams.value.has(teamId);
}

function expandAll() {
  expandedTeams.value = new Set(filteredTeams.value.map(t => t.id));
}

function collapseAll() {
  expandedTeams.value.clear();
}
</script>

<template>
  <div class="team-list-container">
    <div class="controls-wrapper">
      <!-- Logo & Title -->
      <div class="logo-section">
        <img src="/logo.svg" alt="NFL IR Logo" class="logo" />
        <h1 class="app-title">NFL IR Rapport</h1>
      </div>
      
      <div class="controls-row">
        <!-- Search Bar -->
        <div class="search-container">
          <input 
            v-model="searchQuery"
            @focus="showDropdown = true"
            @blur="setTimeout(() => showDropdown = false, 200)"
            type="text"
            placeholder="Search teams or players..."
            class="search-input"
          />
          <button v-if="searchQuery" @click="clearSearch" class="clear-button">✕</button>
          
          <!-- Dropdown -->
          <div v-if="showDropdown && searchResults.length > 0" class="search-dropdown">
            <div 
              v-for="(result, index) in searchResults" 
              :key="index"
              @click="selectResult(result)"
              class="search-result"
            >
              <span class="result-type">{{ result.type === 'team' ? '🏈' : '👤' }}</span>
              <span>{{ result.match }}</span>
            </div>
          </div>
        </div>
        
        <!-- Refresh Button -->
        <button @click="handleRefresh" class="refresh-button" title="Refresh data from ESPN">
          🔄 Refresh
        </button>
      </div>
    </div>
    
    <!-- Legend -->
    <div class="legend-box">
      <h3 class="legend-title">Legend</h3>
      <div class="legend-items">
        <div class="legend-item">
          <span class="badge-out badge-demo">OUT</span>
          <span>Out / IR / PUP</span>
        </div>
        <div class="legend-item">
          <span class="badge-questionable badge-demo">Q</span>
          <span>Questionable</span>
        </div>
        <div class="legend-item">
          <span class="badge-doubtful badge-demo">D</span>
          <span>Doubtful</span>
        </div>
        <div class="legend-item">
          <span class="star-demo">⭐</span>
          <span>Key Position</span>
        </div>
      </div>
    </div>
    
    <!-- Filter Controls -->
    <div class="filter-controls">
      <label>
        <input type="checkbox" v-model="hideHealthy" />
        Hide healthy players
      </label>
      
      <div class="toggle-buttons">
        <button @click="expandAll" class="toggle-btn">Expand All</button>
        <button @click="collapseAll" class="toggle-btn">Collapse All</button>
      </div>
    </div>

    <!-- Teams Grid -->
    <div class="teams-grid">
      <div v-for="team in filteredTeams" :key="team.id" class="team-container">
        <div class="team-header" @click="toggleTeam(team.id)">
          <div class="team-title">
            <span class="collapse-icon">{{ isExpanded(team.id) ? '▼' : '▶' }}</span>
            <img v-if="team.logo" :src="team.logo" :alt="team.name" class="team-logo" />
            <h2>{{ team.name }}</h2>
            <span class="player-count">{{ team.players.length }}</span>
          </div>
          <a 
            :href="`https://www.espn.com/nfl/team/injuries/_/name/${team.abbreviation.toLowerCase()}`"
            target="_blank"
            class="injuries-link"
            @click.stop
          >
            →
          </a>
        </div>
        
        <div v-if="isExpanded(team.id)" class="players-list">
          <PlayerRow 
            v-for="player in team.players" 
            :key="player.id" 
            :player="player"
          />
        </div>
      </div>
    </div>
    
    <div v-if="filteredTeams.length === 0" class="no-results">
      No results found
    </div>
  </div>
</template>

<style scoped>
.team-list-container {
  max-width: 100%;
  margin: 0;
  padding: 0;
  background: #f1f5f9;
  min-height: 100vh;
}

.controls-wrapper {
  position: sticky;
  top: 0;
  background: linear-gradient(135deg, #475569 0%, #64748b 100%);
  padding: 20px;
  margin: 0;
  box-shadow: 0 4px 12px rgba(71, 85, 105, 0.3);
  z-index: 20;
}

.logo-section {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 16px;
}

.logo {
  width: 50px;
  height: 50px;
  filter: drop-shadow(0 2px 8px rgba(0, 0, 0, 0.3));
}

.app-title {
  margin: 0;
  font-size: 28px;
  font-weight: 700;
  color: white;
  text-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
  letter-spacing: 0.5px;
}

.controls-row {
  display: flex;
  gap: 12px;
  align-items: center;
}

.search-container {
  flex: 1;
  position: relative;
}

.search-input {
  width: 100%;
  padding: 12px 40px 12px 16px;
  font-size: 15px;
  border: 2px solid transparent;
  border-radius: 10px;
  outline: none;
  transition: all 0.2s;
  background: white;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.search-input:focus {
  border-color: #10b981;
  box-shadow: 0 4px 12px rgba(16, 185, 129, 0.3);
}

.clear-button {
  position: absolute;
  right: 12px;
  top: 50%;
  transform: translateY(-50%);
  background: transparent;
  border: none;
  font-size: 18px;
  color: #9ca3af;
  cursor: pointer;
  padding: 4px 8px;
  transition: color 0.2s;
}

.clear-button:hover {
  color: #374151;
}

.search-dropdown {
  position: absolute;
  top: calc(100% + 8px);
  left: 0;
  right: 0;
  background: white;
  border: 2px solid #10b981;
  border-radius: 10px;
  max-height: 300px;
  overflow-y: auto;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.15);
  z-index: 100;
}

.search-result {
  padding: 12px 16px;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 10px;
  transition: all 0.15s;
  border-bottom: 1px solid #f1f5f9;
}

.search-result:last-child {
  border-bottom: none;
}

.search-result:hover {
  background: linear-gradient(90deg, #d1fae5 0%, #a7f3d0 100%);
  transform: translateX(4px);
}

.result-type {
  font-size: 18px;
}

.refresh-button {
  padding: 12px 24px;
  font-size: 15px;
  font-weight: 600;
  background: #10b981;
  color: white;
  border: none;
  border-radius: 10px;
  cursor: pointer;
  transition: all 0.2s;
  white-space: nowrap;
  box-shadow: 0 2px 8px rgba(16, 185, 129, 0.4);
}

.refresh-button:hover {
  background: #059669;
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(16, 185, 129, 0.5);
}

.refresh-button:active {
  transform: translateY(0);
}

.legend-box {
  background: white;
  border-radius: 0;
  padding: 12px 20px;
  margin: 0;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
  border-left: 4px solid #10b981;
  border-bottom: 1px solid #e2e8f0;
}

.legend-title {
  margin: 0 0 8px 0;
  font-size: 12px;
  font-weight: 700;
  color: #334155;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.legend-items {
  display: flex;
  gap: 20px;
  flex-wrap: wrap;
}

.legend-item {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  color: #64748b;
}

.badge-demo {
  display: inline-block;
  font-size: 10px;
  padding: 3px 8px;
  border-radius: 12px;
  color: white;
  font-weight: 700;
  line-height: 1.2;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.badge-out {
  background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%);
  box-shadow: 0 2px 4px rgba(239, 68, 68, 0.4);
}

.badge-questionable {
  background: linear-gradient(135deg, #fb923c 0%, #f97316 100%);
  box-shadow: 0 2px 4px rgba(251, 146, 60, 0.4);
}

.badge-doubtful {
  background: linear-gradient(135deg, #f97316 0%, #ea580c 100%);
  box-shadow: 0 2px 4px rgba(249, 115, 22, 0.4);
}

.star-demo {
  font-size: 14px;
  line-height: 1;
}

.filter-controls {
  padding: 12px 20px;
  margin: 0;
  background: white;
  border-radius: 0;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
  border-left: 4px solid #10b981;
  border-bottom: 1px solid #e2e8f0;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.filter-controls label {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 16px;
  cursor: pointer;
  user-select: none;
  color: #334155;
  font-weight: 600;
}

.filter-controls input[type="checkbox"] {
  width: 20px;
  height: 20px;
  cursor: pointer;
  accent-color: #10b981;
}

.toggle-buttons {
  display: flex;
  gap: 8px;
}

.toggle-btn {
  padding: 8px 16px;
  font-size: 13px;
  font-weight: 600;
  background: #f1f5f9;
  color: #475569;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s;
}

.toggle-btn:hover {
  background: #10b981;
  color: white;
  border-color: #10b981;
}

.teams-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 0;
  padding: 0;
}

@media (min-width: 1024px) {
  .teams-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (min-width: 1536px) {
  .teams-grid {
    grid-template-columns: repeat(3, 1fr);
  }
}

.team-container {
  border: 0;
  border-right: 1px solid #e2e8f0;
  border-bottom: 1px solid #e2e8f0;
  padding: 0;
  background: white;
  transition: all 0.2s;
  overflow: hidden;
}

.team-container:hover {
  background: #f8fafc;
}

.team-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px;
  cursor: pointer;
  user-select: none;
  transition: background 0.2s;
  border-bottom: 2px solid #e2e8f0;
}

.team-header:hover {
  background: #f1f5f9;
}

.team-title {
  display: flex;
  align-items: center;
  gap: 12px;
  flex: 1;
}


.team-logo {
  width: 32px;
  height: 32px;
  object-fit: contain;
}

.team-header h2 {
  margin: 0;
  font-size: 18px;
  color: #475569;
  font-weight: 700;
}

.player-count {
  font-size: 12px;
  color: #94a3b8;
  font-weight: 600;
  padding: 2px 8px;
  background: #f1f5f9;
  border-radius: 10px;
}

.injuries-link {
  font-size: 18px;
  color: #10b981;
  text-decoration: none;
  font-weight: 600;
  transition: all 0.2s;
  padding: 4px 8px;
  border-radius: 8px;
}

.injuries-link:hover {
  background: #d1fae5;
}

.players-list {
  display: flex;
  flex-direction: column;
  gap: 0;
  padding: 0;
  animation: slideDown 0.2s ease-out;
}

@keyframes slideDown {
  from {
    opacity: 0;
    transform: translateY(-10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.no-results {
  text-align: center;
  padding: 60px 20px;
  color: #64748b;
  font-size: 18px;
  font-weight: 500;
}
</style>