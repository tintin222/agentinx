export function buildCliCommandLabel(): string {
  const args = process.argv.slice(2);
  return args.length > 0 ? `agentinx ${args.join(" ")}` : "agentinx";
}
