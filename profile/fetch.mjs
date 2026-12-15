
import fs from "node:fs";
import path from "node:path";

const username = "priyadharshini753753";
const token = process.env.GITHUB_TOKEN;

if (!token) {
  console.log("GITHUB_TOKEN not found. Sample data will be used.");
  process.exit(0);
}

const query = `
query($username: String!) {
  user(login: $username) {
    login
    name
    followers { totalCount }
    repositories(
      first: 100
      ownerAffiliations: OWNER
      orderBy: { field: UPDATED_AT, direction: DESC }
    ) {
      totalCount
      nodes {
        name
        url
        description
        stargazerCount
        primaryLanguage { name color }
        languages(first: 20) {
          edges {
            size
            node { name color }
          }
        }
      }
    }
    contributionsCollection {
      totalCommitContributions
      contributionCalendar {
        totalContributions
        weeks {
          contributionDays {
            date
            contributionCount
            color
          }
        }
      }
    }
  }
  pullRequests: search(
    query: "author:${username} type:pr"
    type: ISSUE
    first: 1
  ) {
    issueCount
  }
  issues: search(
    query: "author:${username} type:issue"
    type: ISSUE
    first: 1
  ) {
    issueCount
  }
}
`;

try {
  const response = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      query,
      variables: { username },
    }),
  });

  const result = await response.json();

  if (!response.ok || result.errors) {
    throw new Error(JSON.stringify(result.errors || result));
  }

  const user = result.data.user;

  if (!user) {
    throw new Error("GitHub user not found.");
  }

  const repositories = user.repositories.nodes;

  const languageMap = {};

  for (const repo of repositories) {
    for (const edge of repo.languages.edges) {
      const { name, color } = edge.node;
      languageMap[name] ??= { name, color, size: 0 };
      languageMap[name].size += edge.size;
    }
  }

  const languages = Object.values(languageMap).sort(
    (a, b) => b.size - a.size
  );

  const stars = repositories.reduce(
    (total, repo) => total + repo.stargazerCount,
    0
  );

  const data = {
    username: user.login,
    name: user.name,
    followers: user.followers.totalCount,
    commits: user.contributionsCollection.totalCommitContributions,
    pullRequests: result.data.pullRequests.issueCount,
    issues: result.data.issues.issueCount,
    stars,
    repos: user.repositories.totalCount,
    contributions: user.contributionsCollection.contributionCalendar,
    languages,
    repositories,
    fetchedAt: new Date().toISOString(),
  };

  const outputPath = path.resolve("profile/data/github.json");

  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, JSON.stringify(data, null, 2));

  console.log("GitHub profile data saved successfully!");
} catch (error) {
  console.error("GitHub data fetch failed:", error.message);
  process.exitCode = 1;
}
