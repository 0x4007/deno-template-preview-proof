interface Deployment {
  mode: "preview";
  msg: string;
  run_url: string;
  sha: string;
  ts: string;
  url_line: string;
}

interface PreviewData {
  version: 1;
  projects: Record<string, Deployment[]>;
}

const marker = "<!-- deno-deploy-preview -->";
const dataPrefix = "<!-- deno-deploy-preview:data ";

export function renderPreviewComment(
  existingBody: string,
  project: string,
  deployment: Deployment,
  repository: string,
  pullRequest: string,
): string {
  const data = parseData(existingBody);
  const history = data.projects[project] ?? [];
  const withoutCurrent = history.filter((entry) => entry.sha !== deployment.sha);
  data.projects[project] = [...withoutCurrent, deployment].slice(-11);

  const lines = [marker, `${dataPrefix}${JSON.stringify(data)} -->`];
  for (const [projectName, entries] of Object.entries(data.projects).sort()) {
    if (Object.keys(data.projects).length > 1) {
      lines.push("", `<code>${escapeHtml(projectName)}</code>`);
    }
    const newestFirst = [...entries].reverse();
    lines.push("", "<table>", ...row(newestFirst[0], repository, pullRequest), "</table>");
    const previous = newestFirst.slice(1);
    if (previous.length > 0) {
      lines.push(
        "",
        "<details>",
        `<summary><strong>Show ${previous.length} previous deployments</strong></summary>`,
        "",
        "<table>",
      );
      previous.forEach((entry, index) => {
        lines.push(...row(entry, repository, pullRequest));
        if (index < previous.length - 1) lines.push("");
      });
      lines.push("</table>", "", "</details>");
    }
  }
  return lines.join("\n");
}

function parseData(body: string): PreviewData {
  const line = body.split("\n").find((value) => value.startsWith(dataPrefix));
  if (!line) return { version: 1, projects: {} };
  try {
    const parsed = JSON.parse(line.slice(dataPrefix.length, -4)) as PreviewData;
    return parsed.version === 1 && parsed.projects ? parsed : { version: 1, projects: {} };
  } catch {
    return { version: 1, projects: {} };
  }
}

function row(entry: Deployment, repository: string, pullRequest: string): string[] {
  const timestamp = new Date(entry.ts).toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "UTC",
  }).replace(",", "");
  const subject = entry.msg.split("\n", 1)[0].trim();
  return [
    "  <tr>",
    `    <td><code><a href="${
      escapeHtml(entry.run_url)
    }"><span>${timestamp}</span></a></code></td>`,
    `    <td><code><a href="/${escapeHtml(repository)}/pull/${escapeHtml(pullRequest)}/commits/${
      escapeHtml(entry.sha)
    }">${escapeHtml(entry.sha.slice(0, 7))}</a></code> <span><a href="${
      escapeHtml(entry.url_line)
    }">${escapeHtml(subject)}</a></span> </td>`,
    "  </tr>",
  ];
}

function escapeHtml(value: string): string {
  return value.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

if (import.meta.main) {
  const existingBody = Deno.args[0] ? await Deno.readTextFile(Deno.args[0]) : "";
  const required = (name: string) => {
    const value = Deno.env.get(name)?.trim();
    if (!value) throw new Error(`${name} is required`);
    return value;
  };
  console.log(renderPreviewComment(
    existingBody,
    required("PREVIEW_APP"),
    {
      mode: "preview",
      msg: required("COMMIT_SUBJECT"),
      run_url: required("RUN_URL"),
      sha: required("DEPLOY_SHA"),
      ts: required("TIMESTAMP"),
      url_line: required("PREVIEW_URL"),
    },
    required("GITHUB_REPOSITORY"),
    required("PR_NUMBER"),
  ));
}
