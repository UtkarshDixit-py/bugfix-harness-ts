/**
 * Load a bug report from a local text file, or from a public GitHub issue URL.
 * GitHub is read through the public API (no login required for public issues).
 */

const GITHUB_ISSUE_URL =
  /^https?:\/\/github\.com\/([^/]+)\/([^/]+)\/issues\/(\d+)\/?$/i;

export class IssueError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "IssueError";
  }
}

export async function loadIssue(source: string, timeoutMs = 30_000): Promise<string> {
  const match = source.trim().match(GITHUB_ISSUE_URL);
  if (match) {
    const [, owner, repo, number] = match;
    return fetchGitHubIssue(owner!, repo!, number!, timeoutMs);
  }
  const { existsSync, readFileSync, statSync } = await import("node:fs");
  if (existsSync(source) && statSync(source).isFile()) {
    return readFileSync(source, "utf8");
  }
  throw new IssueError(
    `not a file or a GitHub issue URL: ${JSON.stringify(source)}\n` +
      "Expected a path to issue.md, or https://github.com/<owner>/<repo>/issues/<n>.",
  );
}

export async function fetchGitHubIssue(
  owner: string,
  repo: string,
  number: string,
  timeoutMs = 30_000,
): Promise<string> {
  const url = `https://api.github.com/repos/${owner}/${repo}/issues/${number}`;
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), timeoutMs);
  let response: Response;
  try {
    response = await fetch(url, {
      headers: {
        Accept: "application/vnd.github+json",
        "User-Agent": "bugfix-harness-ts/0.1",
      },
      signal: ac.signal,
    });
  } catch (err) {
    throw new IssueError(`failed to fetch ${url}: ${(err as Error).message}`);
  } finally {
    clearTimeout(timer);
  }
  const text = await response.text();
  if (!response.ok) {
    throw new IssueError(`GitHub API HTTP ${response.status} for ${url}: ${text.slice(0, 500)}`);
  }
  const payload = JSON.parse(text) as {
    title?: string;
    body?: string;
    html_url?: string;
  };
  const title = payload.title || "";
  const body = payload.body || "";
  const htmlUrl = payload.html_url || url;
  return `# ${title}\n\nSource: ${htmlUrl}\n\n${body}`.trim() + "\n";
}
