# API Fix: Injury Data Location

## The Issue
The ESPN API does **NOT** have a separate `/injuries` endpoint that returns data. When queried, it returns an empty object `{}`.

## The Solution
Injury data is **embedded in the roster endpoint** under each athlete's `injuries` array.

### Roster Endpoint Structure
```
GET https://site.api.espn.com/apis/site/v2/sports/football/nfl/teams/{teamId}/roster

Response:
{
  "athletes": [
    {
      "position": "Offense",
      "items": [
        {
          "id": "12345",
          "displayName": "Player Name",
          "position": {
            "abbreviation": "QB"
          },
          "injuries": [
            {
              "status": "Out",
              "date": "2025-11-02T16:37Z",
              "longComment": "Player is out with injury",
              "type": "Ankle"
            }
          ]
        }
      ]
    }
  ]
}
```

## What Changed
The `fetchTeamRoster()` function now:
1. Flattens the position groups (`data.athletes` array of groups)
2. Extracts the `injuries` array from each athlete
3. Takes the first (most recent) injury if multiple exist
4. Maps injury fields to our `Injury` type

## What Was Removed
- `fetchTeamInjuries()` function (no longer needed)
- Third API call in `Promise.all` (now only fetches roster + depth chart)

## Expected Result
Now when you click "Generate", you should see:
- All players listed per team
- Yellow injury badges on injured players (e.g., "Out")
- Working "Team injuries" links to ESPN
- "Hide healthy players" checkbox that filters to show only injured players

The injury badges will show the **status** (Out, Questionable, Doubtful, IR, etc.) and tooltip with details.
