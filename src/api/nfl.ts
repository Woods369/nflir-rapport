// Types
export interface Team {
  id: string;
  name: string;
  abbreviation: string;
  logo?: string;
  color?: string;
}

export interface Injury {
  status?: string;
  type?: string;
  comment?: string;
  date?: string;
  practiceStatus?: string;
}

export interface Player {
  id: string;
  name: string;
  position: string;
  depthRank: number | null;
  isStarter: boolean;
  injury: Injury | null;
}

export interface TeamWithPlayers {
  id: string;
  name: string;
  abbreviation: string;
  logo?: string;
  color?: string;
  players: Player[];
}

// Fetch all NFL teams
export async function fetchTeams(): Promise<Team[]> {
  const response = await fetch('https://site.api.espn.com/apis/site/v2/sports/football/nfl/teams');
  if (!response.ok) throw new Error('Failed to fetch teams');
  
  const data = await response.json();
  const teams = data?.sports?.[0]?.leagues?.[0]?.teams || [];
  
  return teams.map((t: any) => {
    const team = t.team || t;
    const logo = team.logos?.[0]?.href || '';
    return {
      id: String(team.id),
      name: team.displayName || team.name || '',
      abbreviation: team.abbreviation || '',
      logo,
      color: team.color || '',
    };
  });
}

// Fetch roster for a specific team (includes embedded injury data)
export async function fetchTeamRoster(teamId: string): Promise<any[]> {
  const response = await fetch(`https://site.api.espn.com/apis/site/v2/sports/football/nfl/teams/${teamId}/roster`);
  if (!response.ok) throw new Error(`Failed to fetch roster for team ${teamId}`);
  
  const data = await response.json();
  let athletes: any[] = [];
  
  if (Array.isArray(data.athletes)) {
    // athletes is an array of position groups
    for (const group of data.athletes) {
      if (group.items && Array.isArray(group.items)) {
        athletes = athletes.concat(group.items);
      }
    }
  } else if (data.athletes && typeof data.athletes === 'object') {
    // Grouped by position
    athletes = Object.values(data.athletes).flat();
  } else if (Array.isArray(data.items)) {
    athletes = data.items;
  }
  
  return athletes.map((a: any) => {
    // Extract injury data from embedded injuries array
    let injury: Injury | null = null;
    if (a.injuries && Array.isArray(a.injuries) && a.injuries.length > 0) {
      // Get the most recent injury (first in array is usually most recent)
      const latestInjury = a.injuries[0];
      injury = {
        status: latestInjury.status || latestInjury.longComment || '',
        type: latestInjury.type || '',
        comment: latestInjury.longComment || latestInjury.details || '',
        date: latestInjury.date || '',
        practiceStatus: latestInjury.practiceStatus || '',
      };
    }
    
    return {
      id: String(a.id || ''),
      name: a.displayName || a.fullName || a.athlete?.displayName || a.athlete?.fullName || '',
      position: a.position?.abbreviation || a.position?.displayName || '',
      injury,
    };
  });
}

// Fetch depth chart for a specific team
export async function fetchTeamDepthChart(teamId: string): Promise<any[]> {
  const response = await fetch(`https://site.api.espn.com/apis/site/v2/sports/football/nfl/teams/${teamId}/depthchart`);
  if (!response.ok) throw new Error(`Failed to fetch depth chart for team ${teamId}`);
  
  const data = await response.json();
  const positions = data?.positions || [];
  const entries: any[] = [];
  
  for (const pos of positions) {
    const athletes = pos.athletes || pos.items || [];
    const positionName = pos.abbreviation || pos.displayName || pos.name || '';
    
    for (const a of athletes) {
      const athleteId = String(a.athlete?.id || a.id || '');
      const rank = a.rank != null ? a.rank : (a.slot != null ? a.slot : null);
      
      entries.push({
        athleteId,
        position: positionName,
        rank,
        starter: rank === 1,
      });
    }
  }
  
  return entries;
}

// Fetch all teams with complete data (roster with embedded injuries, depth chart)
export async function fetchAllTeamsData(): Promise<TeamWithPlayers[]> {
  const teams = await fetchTeams();
  const results: TeamWithPlayers[] = [];
  
  for (const team of teams) {
    try {
      const [roster, depthChart] = await Promise.all([
        fetchTeamRoster(team.id),
        fetchTeamDepthChart(team.id),
      ]);
      
      // Build player map from roster (which includes injury data)
      const playerMap = new Map<string, Player>();
      
      for (const r of roster) {
        if (r.id) {
          playerMap.set(r.id, {
            id: r.id,
            name: r.name,
            position: r.position,
            depthRank: null,
            isStarter: false,
            injury: r.injury,  // Already extracted from roster
          });
        }
      }
      
      // Merge depth chart
      for (const d of depthChart) {
        if (d.athleteId) {
          if (!playerMap.has(d.athleteId)) {
            // Add player from depth chart if not in roster
            playerMap.set(d.athleteId, {
              id: d.athleteId,
              name: '',
              position: d.position,
              depthRank: null,
              isStarter: false,
              injury: null,
            });
          }
          
          const player = playerMap.get(d.athleteId)!;
          if (d.rank !== null && (player.depthRank === null || d.rank < player.depthRank)) {
            player.depthRank = d.rank;
          }
          if (d.starter) {
            player.isStarter = true;
          }
        }
      }
      
      // Convert map to array and sort
      const players = Array.from(playerMap.values()).sort((a, b) => {
        // Sort by: isStarter desc, depthRank asc (nulls last), position asc, name asc
        if (a.isStarter !== b.isStarter) return a.isStarter ? -1 : 1;
        
        if (a.depthRank !== null && b.depthRank !== null) {
          if (a.depthRank !== b.depthRank) return a.depthRank - b.depthRank;
        } else if (a.depthRank !== null) {
          return -1;
        } else if (b.depthRank !== null) {
          return 1;
        }
        
        if (a.position !== b.position) return a.position.localeCompare(b.position);
        return a.name.localeCompare(b.name);
      });
      
      results.push({
        id: team.id,
        name: team.name,
        abbreviation: team.abbreviation,
        logo: team.logo,
        color: team.color,
        players,
      });
    } catch (error) {
      console.error(`Failed to fetch data for team ${team.name}:`, error);
      // Continue with other teams
    }
  }
  
  return results;
}
