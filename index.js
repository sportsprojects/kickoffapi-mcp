#!/usr/bin/env node
/**
 * @kickoffapi/mcp - Official Model Context Protocol (MCP) Server for KickoffAPI
 * Zero-dependency Stdio transport for Claude Desktop, Cursor, Claude Code, Antigravity, and custom AI agents.
 */

const readline = require('node:readline');

const SUPPORTED_PROTOCOL_VERSIONS = ['2025-06-18', '2025-03-26', '2024-11-05'];
const DEFAULT_PROTOCOL_VERSION = '2025-06-18';
const SERVER_NAME = 'kickoffapi-mcp';
const SERVER_VERSION = '1.0.2';

const READ_ONLY_ANNOTATIONS = (title) => ({
  title,
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: true,
});

const KICKOFF_TOOLS = [
  {
    name: 'get_live_scores',
    title: 'Get Live Football Scores',
    description: 'Fetch real-time live football scores, current match minute, and scorelines across all active leagues.',
    annotations: READ_ONLY_ANNOTATIONS('Get Live Football Scores'),
    inputSchema: {
      type: 'object',
      properties: {
        league_id: { type: 'string', description: 'Filter by specific league ID (e.g., "pl", "ucl", "laliga")' },
        timeframe: { type: 'string', description: 'Optional timeframe filter (e.g. "today", "live")' },
      },
    },
  },
  {
    name: 'get_fixtures',
    title: 'Get Football Fixtures',
    description: 'Get scheduled or historical football fixtures (1872–2027 archive) by date, league, or season, with teams, venues, and kick-off times.',
    annotations: READ_ONLY_ANNOTATIONS('Get Football Fixtures'),
    inputSchema: {
      type: 'object',
      properties: {
        date: { type: 'string', description: 'Match date in YYYY-MM-DD format (e.g. "2027-01-16")' },
        league_id: { type: 'string', description: 'Filter fixtures by league ID (e.g. "pl", "laliga")' },
        season: { type: ['string', 'number'], description: 'Season start year (1872–2027, e.g. 2026 or 1998)' },
        status: { type: 'string', description: 'Filter by fixture status (e.g. "scheduled", "finished", "live")' },
      },
    },
  },
  {
    name: 'get_fixture_details',
    title: 'Get Fixture Details',
    description: 'Get comprehensive match details including lineups, substitutions, goal events, cards, and match statistics.',
    annotations: READ_ONLY_ANNOTATIONS('Get Fixture Details'),
    inputSchema: {
      type: 'object',
      properties: {
        fixture_id: { type: 'string', description: 'Unique fixture/match identifier' },
      },
      required: ['fixture_id'],
    },
  },
  {
    name: 'get_standings',
    title: 'Get League Standings',
    description: 'Get league table rankings, points, goal difference, form guide, and home/away splits.',
    annotations: READ_ONLY_ANNOTATIONS('Get League Standings'),
    inputSchema: {
      type: 'object',
      properties: {
        league_id: { type: 'string', description: 'League identifier (e.g. "pl", "laliga", "seriea")' },
        season: { type: 'string', description: 'Season year (e.g. "2025" or "2027")' },
      },
      required: ['league_id'],
    },
  },
  {
    name: 'get_projections',
    title: 'Get Match Projections',
    description: 'Get AI/statistical match projections including expected goals (xG), win/draw/loss probabilities, and Poisson/Dixon-Coles scoreline distributions.',
    annotations: READ_ONLY_ANNOTATIONS('Get Match Projections'),
    inputSchema: {
      type: 'object',
      properties: {
        fixture_id: { type: 'string', description: 'Fixture ID to calculate projections for' },
        home_team_id: { type: 'string', description: 'Home team ID if querying without a fixture ID' },
        away_team_id: { type: 'string', description: 'Away team ID if querying without a fixture ID' },
      },
    },
  },
  {
    name: 'get_team_stats',
    title: 'Get Team Statistics',
    description: 'Get team performance metrics including recent form, goals scored/conceded averages, clean sheets, and head-to-head records.',
    annotations: READ_ONLY_ANNOTATIONS('Get Team Statistics'),
    inputSchema: {
      type: 'object',
      properties: {
        team_id: { type: 'string', description: 'Team identifier (e.g. "arsenal", "real-madrid")' },
        league_id: { type: 'string', description: 'Optional league ID for tournament-specific statistics' },
      },
      required: ['team_id'],
    },
  },
  {
    name: 'get_player_stats',
    title: 'Get Player Profile & Career',
    description:
      "Get a player's profile and club history: name, date of birth, nationality and the clubs they have played for. " +
      "Goals, assists, minutes and shots are PER MATCH, not per player - use get_fixture_details for a fixture's " +
      'statistics, and the /topscorers and /topassists leaderboards for goals and assists over a season.',
    annotations: READ_ONLY_ANNOTATIONS('Get Player Profile & Career'),
    inputSchema: {
      type: 'object',
      properties: {
        player_id: { type: 'string', description: 'Player identifier or slug' },
        team_id: { type: 'string', description: 'Optional team identifier' },
      },
      required: ['player_id'],
    },
  },
  {
    name: 'get_odds',
    title: 'Get Match Odds',
    description: 'Get real-time betting odds (1X2 match winner, Over/Under 2.5 goals, Both Teams to Score) across major bookmakers, optionally including KickoffAPI Dixon-Coles fair odds.',
    annotations: READ_ONLY_ANNOTATIONS('Get Match Odds'),
    inputSchema: {
      type: 'object',
      properties: {
        fixture_id: { type: 'string', description: 'Fixture identifier' },
        market: { type: 'string', description: 'Market type (e.g. "1x2", "totals", "btts")' },
        include_model: { type: 'boolean', description: 'When true, also append Dixon-Coles synthetic fair odds (includeModel=true)' },
      },
      required: ['fixture_id'],
    },
  },
  {
    name: 'search_teams_and_leagues',
    title: 'Search Teams & Leagues',
    description: 'Search for football teams, leagues, competitions, and venues by name to discover IDs and slugs.',
    annotations: READ_ONLY_ANNOTATIONS('Search Teams & Leagues'),
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Search keywords (e.g. "Manchester", "Premier League", "Bayern")' },
        type: { type: 'string', description: 'Filter by entity type ("team", "league", or "all")' },
      },
      required: ['query'],
    },
  },
  {
    name: 'get_season_sim',
    title: 'Get Season Simulation',
    description: 'Get Monte Carlo season simulation results, title race probabilities, top 4 qualification chances, and relegation risks.',
    annotations: READ_ONLY_ANNOTATIONS('Get Season Simulation'),
    inputSchema: {
      type: 'object',
      properties: {
        league_id: { type: 'string', description: 'League identifier (e.g. "pl", "laliga")' },
        season: { type: 'string', description: 'Optional season year (e.g. "2025" or "2027")' },
      },
      required: ['league_id'],
    },
  },
  {
    name: 'get_xg',
    title: 'Calculate Expected Goals (xG)',
    description: 'Calculate expected goals (xG) for a specific shot or match using the KickoffAPI gradient-boosted xG model.',
    annotations: READ_ONLY_ANNOTATIONS('Calculate Expected Goals (xG)'),
    inputSchema: {
      type: 'object',
      properties: {
        distance: { type: 'number', description: 'Shot distance to goal line in meters' },
        angle: { type: 'number', description: 'Shot angle relative to goal center in degrees' },
        body_part: { type: 'string', description: 'Body part used ("foot" or "header")' },
        situation: { type: 'string', description: 'Match situation ("open_play", "set_piece", "direct_freekick", "penalty")' },
        league: { type: 'string', description: 'League identifier or competition' },
        season: { type: 'number', description: 'Season year (e.g. 2025 or 2026)' },
      },
    },
  },
  {
    name: 'get_value_bets',
    title: 'Get Value Betting Edges',
    description: 'Find market betting opportunities where statistical model probability exceeds bookmaker implied probability (positive Expected Value / EV).',
    annotations: READ_ONLY_ANNOTATIONS('Get Value Betting Edges'),
    inputSchema: {
      type: 'object',
      properties: {
        league_id: { type: 'string', description: 'Filter by league ID (e.g. "pl", "laliga")' },
        min_edge: { type: 'number', description: 'Minimum positive edge threshold (e.g. 0.05 for 5%)' },
        limit: { type: 'number', description: 'Maximum recommendations to return (default 20)' },
      },
    },
  },
  {
    name: 'get_fixture_insights',
    title: 'Get Fixture Insights',
    description: 'Retrieve statistical match insights, head-to-head simulations, form trajectories, and projected score probabilities for an upcoming fixture.',
    annotations: READ_ONLY_ANNOTATIONS('Get Fixture Insights'),
    inputSchema: {
      type: 'object',
      properties: {
        fixture_id: { type: 'string', description: 'Fixture identifier (e.g. "fx_8K3mZ0pQ" or numeric ID)' },
      },
      required: ['fixture_id'],
    },
  },
];

function getApiKey() {
  return process.env.KICKOFFAPI_KEY || process.env.KICKOFF_API_KEY || '';
}

function getBaseUrl() {
  let url = process.env.KICKOFFAPI_BASE_URL || 'https://api.kickoffapi.com';
  return url.replace(/\/+$/, '');
}

async function executeTool(name, args) {
  const apiKey = getApiKey();
  if (!apiKey) {
    return {
      isError: true,
      content: [
        {
          type: 'text',
          text: 'Error: Missing KickoffAPI API key. Set the KICKOFFAPI_KEY environment variable in your MCP configuration.',
        },
      ],
    };
  }

  const baseUrl = getBaseUrl();
  const headers = {
    'x-api-key': apiKey,
    'Accept': 'application/json',
    'User-Agent': 'KickoffAPI-MCP/1.0.0',
  };

  try {
    let endpoint = '';
    let method = 'GET';
    let body = null;

    switch (name) {
      case 'get_live_scores': {
        const params = new URLSearchParams({ live: 'true' });
        if (args.league_id) params.set('leagueId', args.league_id);
        endpoint = `/api/v2/fixtures?${params.toString()}`;
        break;
      }
      case 'get_fixtures': {
        const params = new URLSearchParams();
        if (args.date) params.set('date', args.date);
        if (args.league_id) params.set('leagueId', args.league_id);
        if (args.season != null && args.season !== '') params.set('season', String(args.season));
        if (args.status) params.set('status', args.status);
        endpoint = `/api/v2/fixtures?${params.toString()}`;
        break;
      }
      case 'get_fixture_details': {
        if (!args.fixture_id) throw new Error('fixture_id is required');
        endpoint = `/api/v2/fixtures/${encodeURIComponent(args.fixture_id)}`;
        break;
      }
      case 'get_standings': {
        if (!args.league_id) throw new Error('league_id is required');
        const params = new URLSearchParams({ leagueId: args.league_id });
        if (args.season) params.set('season', args.season);
        endpoint = `/api/v2/standings?${params.toString()}`;
        break;
      }
      case 'get_projections': {
        if (args.fixture_id) {
          endpoint = `/api/v2/fixtures/${encodeURIComponent(args.fixture_id)}/projection`;
        } else if (args.home_team_id && args.away_team_id) {
          endpoint = `/api/v2/predictions/elo?team1=${encodeURIComponent(args.home_team_id)}&team2=${encodeURIComponent(args.away_team_id)}`;
        } else {
          endpoint = `/api/v2/predictions/elo`;
        }
        break;
      }
      case 'get_team_stats': {
        if (!args.team_id) throw new Error('team_id is required');
        const params = new URLSearchParams();
        if (args.league_id) params.set('league', args.league_id);
        endpoint = `/api/v2/teams/${encodeURIComponent(args.team_id)}/statistics?${params.toString()}`;
        break;
      }
      case 'get_player_stats': {
        if (!args.player_id) throw new Error('player_id is required');
        // This called /api/v2/players/{id}, which the API does not have: the
        // v2 route table has /players, /players/{id}/career and
        // /players/{id}/predictions, and no single-player detail route. Every
        // call therefore answered 404 - live-verified against production.
        //
        // /players/{id}/career IS the documented single-player route, and it
        // is the one every SDK client uses (player_career(id)), so the MCP
        // server now agrees with the rest of the estate.
        endpoint = `/api/v2/players/${encodeURIComponent(args.player_id)}/career`;
        break;
      }
      case 'get_odds': {
        if (!args.fixture_id) throw new Error('fixture_id is required');
        const params = new URLSearchParams({ fixture: args.fixture_id });
        if (args.market) params.set('market', args.market);
        if (args.include_model === true) params.set('includeModel', 'true');
        endpoint = `/api/v2/odds?${params.toString()}`;
        break;
      }
      case 'search_teams_and_leagues': {
        if (!args.query) throw new Error('query is required');
        const params = new URLSearchParams({ q: args.query });
        if (args.type) params.set('type', args.type);
        endpoint = `/api/v2/resolve?${params.toString()}`;
        break;
      }
      case 'get_season_sim': {
        if (!args.league_id) throw new Error('league_id is required');
        const params = new URLSearchParams({ league: args.league_id });
        if (args.season) params.set('season', args.season);
        endpoint = `/api/v2/insights/season-sim?${params.toString()}`;
        break;
      }
      case 'get_xg': {
        const params = new URLSearchParams();
        if (args.distance != null) params.set('distance', String(args.distance));
        if (args.angle != null) params.set('angle', String(args.angle));
        if (args.body_part) params.set('body_part', args.body_part);
        if (args.situation) params.set('situation', args.situation);
        if (args.league) params.set('league', args.league);
        if (args.season) params.set('season', String(args.season));
        endpoint = `/api/v2/xg?${params.toString()}`;
        break;
      }
      case 'get_value_bets': {
        const params = new URLSearchParams();
        if (args.league_id) params.set('league', args.league_id);
        if (args.min_edge != null) params.set('minEdge', String(args.min_edge));
        if (args.limit != null) params.set('limit', String(args.limit));
        endpoint = `/api/v2/value-bets?${params.toString()}`;
        break;
      }
      case 'get_fixture_insights': {
        if (!args.fixture_id) throw new Error('fixture_id is required');
        endpoint = `/api/v2/insights/fixture?fixture=${encodeURIComponent(args.fixture_id)}`;
        break;
      }
      default:
        throw new Error(`Unknown tool: ${name}`);
    }

    const res = await fetch(`${baseUrl}${endpoint}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });

    const data = await res.json().catch(() => null);

    if (!res.ok) {
      const msg = (data && data.error) || `KickoffAPI returned HTTP ${res.status}`;
      return {
        isError: true,
        content: [{ type: 'text', text: `KickoffAPI Error: ${msg}` }],
      };
    }

    return {
      content: [{ type: 'text', text: JSON.stringify(data, null, 2) }],
    };
  } catch (err) {
    return {
      isError: true,
      content: [{ type: 'text', text: `Execution failed: ${err.message || String(err)}` }],
    };
  }
}

async function handleMessage(body) {
  if (!body || typeof body !== 'object') {
    return { jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } };
  }

  const { id, method, params } = body;

  // Handle notifications (no response needed)
  if (id === undefined || id === null) {
    return null;
  }

  switch (method) {
    case 'initialize': {
      const requested = params?.protocolVersion;
      const negotiated = SUPPORTED_PROTOCOL_VERSIONS.includes(requested)
        ? requested
        : DEFAULT_PROTOCOL_VERSION;
      return {
        jsonrpc: '2.0',
        id,
        result: {
          protocolVersion: negotiated,
          capabilities: { tools: { listChanged: false } },
          serverInfo: { name: SERVER_NAME, version: SERVER_VERSION },
        },
      };
    }
    case 'ping': {
      return { jsonrpc: '2.0', id, result: {} };
    }
    case 'tools/list': {
      return {
        jsonrpc: '2.0',
        id,
        result: { tools: KICKOFF_TOOLS },
      };
    }
    case 'tools/call': {
      const toolName = params?.name;
      const toolArgs = params?.arguments || {};
      const result = await executeTool(toolName, toolArgs);
      return { jsonrpc: '2.0', id, result };
    }
    default: {
      return {
        jsonrpc: '2.0',
        id,
        error: { code: -32601, message: `Method not found: ${method}` },
      };
    }
  }
}

function sendJsonRpc(msg) {
  if (msg) {
    process.stdout.write(JSON.stringify(msg) + '\n');
  }
}

function start() {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    terminal: false,
  });

  rl.on('line', async (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    try {
      const body = JSON.parse(trimmed);
      const res = await handleMessage(body);
      if (res) sendJsonRpc(res);
    } catch (err) {
      process.stderr.write(`[kickoffapi-mcp] Parse error: ${err.message}\n`);
      sendJsonRpc({
        jsonrpc: '2.0',
        id: null,
        error: { code: -32700, message: 'Parse error' },
      });
    }
  });

  process.stderr.write(`[kickoffapi-mcp] Server started (stdio mode). Protocol: ${DEFAULT_PROTOCOL_VERSION}\n`);
}

if (require.main === module) {
  start();
}

module.exports = {
  KICKOFF_TOOLS,
  executeTool,
  handleMessage,
  start,
};
