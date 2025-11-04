<script setup lang="ts">
import type { Player } from '../api/nfl';

defineProps<{
  player: Player;
}>();

function formatInjuryBadge(injury: any) {
  if (!injury) return '';
  const status = injury.status || '';
  const type = injury.type || '';
  if (type) {
    return status ? `${status} (${type})` : `(${type})`;
  }
  return status;
}

function formatInjuryTooltip(injury: any) {
  if (!injury) return '';
  const parts = [];
  if (injury.comment) parts.push(injury.comment);
  if (injury.status) parts.push(`Status: ${injury.status}`);
  if (injury.type) parts.push(`Type: ${injury.type}`);
  if (injury.practiceStatus) parts.push(`Practice: ${injury.practiceStatus}`);
  if (injury.date) parts.push(`Date: ${injury.date}`);
  return parts.join(' | ');
}

function getInjuryBadgeClass(injury: any) {
  if (!injury || !injury.status) return 'badge-injury';
  
  const status = injury.status.toLowerCase();
  
  // OUT = Ruby red
  if (status.includes('out') || status.includes('ir') || status.includes('pup')) {
    return 'badge-injury badge-out';
  }
  
  // Questionable = Orange calcite
  if (status.includes('questionable') || status.includes('q')) {
    return 'badge-injury badge-questionable';
  }
  
  // Doubtful = Darker orange
  if (status.includes('doubtful') || status.includes('d')) {
    return 'badge-injury badge-doubtful';
  }
  
  // Default green for other statuses
  return 'badge-injury';
}

function isKeyPlayer(player: any) {
  // Key positions that are always important
  const keyPositions = ['QB', 'RB', 'WR', 'TE', 'LT', 'RT', 'C', 'G', 'DE', 'DT', 'OLB', 'MLB', 'ILB', 'CB', 'S', 'FS', 'SS', 'K', 'P'];
  
  // If we have depth rank data, use it
  if (player.isStarter || player.depthRank === 1) {
    return true;
  }
  
  // Otherwise, mark key positions as important
  // Since depth chart is empty, mark common starter positions
  return keyPositions.includes(player.position);
}
</script>

<template>
  <div class="player-row" :class="{ 'key-player': isKeyPlayer(player) }">
    <div class="player-info-left">
      <span v-if="isKeyPlayer(player)" class="star-badge" title="Key Position">⭐</span>
      <a 
        :href="`https://www.espn.com/nfl/player/_/id/${player.id}`" 
        target="_blank"
        class="player-name"
      >
        {{ player.name }}
      </a>
      <span v-if="player.injury" :class="getInjuryBadgeClass(player.injury)" :title="formatInjuryTooltip(player.injury)">
        {{ formatInjuryBadge(player.injury) }}
      </span>
    </div>
    <span class="player-info">
      {{ player.position }}{{ player.depthRank !== null ? `, depth ${player.depthRank}` : '' }}
    </span>
  </div>
</template>

<style scoped>
.player-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 10px 12px;
  border-radius: 8px;
  transition: all 0.15s;
}

.player-row:hover {
  background: linear-gradient(90deg, #f8fafc 0%, #e2e8f0 100%);
  transform: translateX(4px);
}

.key-player {
  background: linear-gradient(90deg, #fefce8 0%, #fef9c3 100%);
  border-left: 3px solid #fbbf24;
  padding-left: 9px;
}

.key-player:hover {
  background: linear-gradient(90deg, #fef3c7 0%, #fde68a 100%);
}

.player-info-left {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 1;
}

.star-badge {
  font-size: 16px;
  line-height: 1;
  cursor: help;
}

.player-name {
  font-weight: 600;
  color: #475569;
  text-decoration: none;
  transition: color 0.2s;
}

.player-name:hover {
  color: #10b981;
  text-decoration: underline;
}

.badge-injury {
  display: inline-block;
  font-size: 11px;
  padding: 4px 10px;
  border-radius: 12px;
  background: linear-gradient(135deg, #34d399 0%, #10b981 100%);
  color: white;
  font-weight: 700;
  cursor: help;
  line-height: 1.2;
  box-shadow: 0 2px 6px rgba(16, 185, 129, 0.4);
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

/* OUT status - Ruby Red */
.badge-out {
  background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%);
  box-shadow: 0 2px 6px rgba(239, 68, 68, 0.5);
}

/* Questionable status - Orange Calcite */
.badge-questionable {
  background: linear-gradient(135deg, #fb923c 0%, #f97316 100%);
  box-shadow: 0 2px 6px rgba(251, 146, 60, 0.5);
}

/* Doubtful status - Darker Orange */
.badge-doubtful {
  background: linear-gradient(135deg, #f97316 0%, #ea580c 100%);
  box-shadow: 0 2px 6px rgba(249, 115, 22, 0.5);
}

.player-info {
  font-size: 14px;
  color: #64748b;
  font-weight: 500;
  white-space: nowrap;
}
</style>
