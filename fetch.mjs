import fs from 'node:fs';
import path from 'node:path';

const config = JSON.parse(fs.readFileSync('profile/config.json', 'utf8'));
const token = process.env.GITHUB_TOKEN;
const outputPath = path.resolve('profile/data/github.json');

if (!token) {
  console.log('GITHUB_TOKEN is not set. Keeping sample mode; no API request was made.');
  process.exit(0);
}

const repositoryFields = `
  nodes {
    name
    url
    description
    stargazerCount
    primaryLanguage { name color }
    languages(first: 20) { edges { size node { name color } } }
  }
  pageInfo { hasNextPage endCursor }
`;
const profileQuery = `
query($login: String!) {
  user(login: $login) {
    login
    name
    followers { totalCount }
    repositories(first: 100, ownerAffiliations: OWNER, privacy: PUBLIC, orderBy: {field: UPDATED_AT, direction: DESC}) {
      totalCount
      ${repositoryFields}
    }
    contributionsCollection {
      totalCommitContributions
      contributionCalendar {
        totalContributions
        weeks { contributionDays { date contributionCount color } }
      }
    }
  }
  pullRequests: search(query: "author:${config.username} type:pr", type: ISSUE, first: 1) { issueCount }
  issues: search(query: "author:${config.username} type:issue", type: ISSUE, first: 1) { issueCount }
}
`;
const repositoriesQuery = `
query($login: String!, $after: String!) {
  user(login: $login) {
    repositories(first: 100, after: $after, ownerAffiliations: OWNER, privacy: PUBLIC, orderBy: {field: UPDATED_AT, direction: DESC}) {
      ${repositoryFields}
    }
  }
}
`;

async function graphql(query, variables) {
  const response = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, variables })
  });
  const payload = await response.json();
  if (!response.ok || payload.errors) throw new Error(JSON.stringify(payload.errors || payload));
  return payload.data;
}

try {
  const first = await graphql(profileQuery, { login: config.username });
  const user = first?.user;
  if (!user) throw new Error(`GitHub user '${config.username}' was not found.`);

  const repositories = [...user.repositories.nodes];
  let pageInfo = user.repositories.pageInfo;
  while (pageInfo.hasNextPage) {
    const next = await graphql(repositoriesQuery, { login: config.username, after: pageInfo.endCursor });
    const page = next.user.repositories;
    repositories.push(...page.nodes);
    pageInfo = page.pageInfo;
  }

  const languageMap = new Map();
  for (const repo of repositories) {
    for (const edge of repo.languages.edges) {
      const current = languageMap.get(edge.node.name) || {
        name: edge.node.name,
        color: edge.node.color || '#888888',
        size: 0
      };
      current.size += edge.size;
      languageMap.set(edge.node.name, current);
    }
  }

  const data = {
    source: 'github-api',
    username: user.login,
    name: user.name || config.name,
    followers: user.followers.totalCount,
    commits: user.contributionsCollection.totalCommitContributions,
    pullRequests: first.pullRequests.issueCount,
    issues: first.issues.issueCount,
    stars: repositories.reduce((sum, repo) => sum + repo.stargazerCount, 0),
    repos: user.repositories.totalCount,
    contributions: user.contributionsCollection.contributionCalendar,
    languages: [...languageMap.values()].sort((a, b) => b.size - a.size),
    repositories,
    fetchedAt: new Date().toISOString()
  };

  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, JSON.stringify(data, null, 2));
  console.log(`GitHub data saved for ${user.login} (${repositories.length} repositories scanned).`);
} catch (error) {
  console.error(`GitHub data fetch failed: ${error.message}`);
  process.exitCode = 1;
}
