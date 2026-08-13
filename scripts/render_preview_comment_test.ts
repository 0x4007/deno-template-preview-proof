import { renderPreviewComment } from "./render_preview_comment.ts";

Deno.test("renders pay.ubq.fi deployment history style", () => {
  const first = renderPreviewComment(
    "",
    "p-sample-app",
    {
      mode: "preview",
      msg: "test: first preview",
      run_url: "https://github.com/0x4007/sample/actions/runs/1",
      sha: "1111111111111111111111111111111111111111",
      ts: "2026-08-13T23:00:00Z",
      url_line: "https://preview-one.example",
    },
    "0x4007/sample",
    "1",
  );
  const second = renderPreviewComment(
    first,
    "p-sample-app",
    {
      mode: "preview",
      msg: "test: second preview",
      run_url: "https://github.com/0x4007/sample/actions/runs/2",
      sha: "2222222222222222222222222222222222222222",
      ts: "2026-08-13T23:05:00Z",
      url_line: "https://preview-two.example",
    },
    "0x4007/sample",
    "1",
  );

  assert(second.startsWith("<!-- deno-deploy-preview -->\n<!-- deno-deploy-preview:data "));
  assert(second.includes("<table>"));
  assert(second.includes("13 Aug 23:05"));
  assert(second.includes(">2222222</a>"));
  assert(second.includes(">test: second preview</a>"));
  assert(second.includes("<summary><strong>Show 1 previous deployments</strong></summary>"));
  assert(second.includes(">1111111</a>"));
});

function assert(value: unknown): asserts value {
  if (!value) throw new Error("Expected value to be truthy.");
}
