export interface CloudSyncConfig {
  gistId: string;
  githubToken: string;
  autoSync: boolean;
}

const DEFAULT_GIST_FILENAME = 'soccer-recruiting-2029-state.json';

let activeGistFilename = DEFAULT_GIST_FILENAME;

export async function createPrivateCloudSyncGist(
  githubToken: string,
  initialState: Record<string, unknown>
): Promise<{ gistId: string; htmlUrl: string }> {
  activeGistFilename = DEFAULT_GIST_FILENAME;
  const res = await fetch('https://api.github.com/gists', {
    method: 'POST',
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${githubToken.trim()}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      description:
        'College Men’s Soccer Recruiting 2029 Dashboard — Private Cloud Sync State',
      public: false,
      files: {
        [activeGistFilename]: {
          content: JSON.stringify(
            { ...initialState, updatedAt: new Date().toISOString() },
            null,
            2
          ),
        },
      },
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`GitHub Gist creation failed (${res.status}): ${errText}`);
  }

  const data = await res.json();
  return { gistId: data.id, htmlUrl: data.html_url };
}

export async function pullCloudSyncGist(
  gistId: string,
  githubToken?: string
): Promise<Record<string, unknown> | null> {
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
  };
  if (githubToken?.trim()) {
    headers.Authorization = `Bearer ${githubToken.trim()}`;
  }

  const res = await fetch(
    `https://api.github.com/gists/${encodeURIComponent(gistId.trim())}`,
    {
      method: 'GET',
      headers,
      cache: 'no-store',
    }
  );

  if (!res.ok) {
    throw new Error(`Failed to fetch Cloud Sync Gist (${res.status})`);
  }

  const data = await res.json();
  const files = (data.files || {}) as Record<string, { content?: string }>;
  const matchedKey =
    (files[DEFAULT_GIST_FILENAME] ? DEFAULT_GIST_FILENAME : undefined) ||
    Object.keys(files).find((k) => k.endsWith('.json')) ||
    Object.keys(files)[0];
  const fileObj = matchedKey ? files[matchedKey] : undefined;
  if (!fileObj || typeof fileObj.content !== 'string') {
    return null;
  }

  if (matchedKey) {
    activeGistFilename = matchedKey;
  }

  return JSON.parse(fileObj.content);
}

export async function pushCloudSyncGist(
  gistId: string,
  githubToken: string,
  statePayload: Record<string, unknown>
): Promise<void> {
  const res = await fetch(
    `https://api.github.com/gists/${encodeURIComponent(gistId.trim())}`,
    {
      method: 'PATCH',
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${githubToken.trim()}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        files: {
          [activeGistFilename]: {
            content: JSON.stringify(
              { ...statePayload, updatedAt: new Date().toISOString() },
              null,
              2
            ),
          },
        },
      }),
    }
  );

  if (!res.ok) {
    throw new Error(`Failed to push Cloud Sync Gist (${res.status})`);
  }
}
