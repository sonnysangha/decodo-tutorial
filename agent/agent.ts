import { defineAgent } from "eve";

export default defineAgent({
  model: "anthropic/claude-sonnet-5.5",
  // No bash, file or generic web tools: the analyst only reads the web through Decodo.
  defaultTools: false,
});
