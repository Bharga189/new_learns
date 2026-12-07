/**
 * ReAct-style agent demo for Freebuff (TypeScript).
 *
 * Demonstrates the ReAct loop structure that Freebuff agents use.
 * In a real Freebuff conversation, the model interleaves reasoning with
 * tool calls, observes results, and repeats until done.
 *
 * Pattern: A1 ReAct from 02-agent-design-patterns.md
 *
 * Run: npx ts-node react_agent.ts (requires ts-node)
 */

interface ToolCall {
  name: string;
  args: Record<string, unknown>;
}

interface Observation {
  tool: string;
  result: string;
  timestamp: number;
}

interface AgentState {
  goal: string;
  memory: Observation[];
  stepCount: number;
  toolCallCount: number;
  budget: number;
  maxSteps: number;
}

interface AgentResult {
  goal: string;
  steps: number;
  toolCalls: number;
  memory: Observation[];
  finalObservation: string;
}

class ReActAgent {
  private state: AgentState;

  constructor(maxSteps: number = 10, budget: number = 30) {
    this.state = {
      goal: "",
      memory: [],
      stepCount: 0,
      toolCallCount: 0,
      budget,
      maxSteps,
    };
  }

  private think(observation: string): string {
    // In a real Freebuff conversation, the model produces the next thought.
    // This is a placeholder showing the pattern.
    if (observation.toLowerCase().includes("error")) {
      return "I see an error; I should reconsider my approach.";
    }
    return "I'll continue with the next step.";
  }

  private simulateToolCall(): ToolCall | null {
    // In a real Freebuff conversation, the model decides whether to call a tool.
    // Here we simulate reading a file on odd steps.
    if (this.state.stepCount % 2 === 1) {
      return {
        name: "read_files",
        args: { path: "microservices/README.md", offset: 1, limit: 50 },
      };
    }
    return null;
  }

  public run(goal: string): AgentResult {
    this.state.goal = goal;
    this.state.memory = [];
    this.state.stepCount = 0;
    this.state.toolCallCount = 0;

    console.log("=== Starting ReAct agent loop (TypeScript) ===\n");
    console.log(`Goal: ${goal}\n`);

    let cycleSummary = "No steps taken yet.";

    while (
      this.state.stepCount < this.state.maxSteps &&
      this.state.toolCallCount < this.state.budget
    ) {
      this.state.stepCount += 1;
      console.log(`--- Step ${this.state.stepCount} ---`);
      console.log(`Budget remaining: ${this.state.budget - this.state.toolCallCount} tool calls`);

      // Reason
      const thought = this.think(cycleSummary);
      console.log(`Thought: ${thought}\n`);

      // Act (optional)
      const toolCall = this.simulateToolCall();
      if (toolCall && this.state.toolCallCount < this.state.budget) {
        const observation: Observation = {
          tool: toolCall.name,
          result: `Read 50 lines of microservices/README.md successfully.`,
          timestamp: Date.now(),
        };
        this.state.toolCallCount += 1;
        this.state.memory.push(observation);
        console.log(`Tool call: ${toolCall.name}(${JSON.stringify(toolCall.args)})`);
        console.log(`Tool result: ${observation.result}\n`);
        cycleSummary = `Step ${this.state.stepCount}: read file, result: ${observation.result}`;
      } else {
        const observation: Observation = {
          tool: "none",
          result: "No tool needed this step — continuing.",
          timestamp: Date.now(),
        };
        this.state.memory.push(observation);
        console.log(`Reflection: ${observation.result}\n`);
        cycleSummary = `Step ${this.state.stepCount}: ${observation.result}`;
      }

      // In a real loop, the model decides to stop based on the observation.
      if (this.state.stepCount >= this.state.maxSteps) {
        break;
      }
    }

    console.log("=== ReAct agent loop finished ===\n");

    return {
      goal: this.state.goal,
      steps: this.state.stepCount,
      toolCalls: this.state.toolCallCount,
      memory: this.state.memory,
      finalObservation: cycleSummary,
    };
  }
}

// --- Demo ---
const agent = new ReActAgent(5, 6);
const result = agent.run(
  "Explore the microservices learning material and summarize the key projects"
);

console.log("\n--- Summary ---");
console.log(`Goal: ${result.goal}`);
console.log(`Steps taken: ${result.steps}`);
console.log(`Tool calls made: ${result.toolCalls}`);
console.log(`Final observation: ${result.finalObservation}`);
console.log("\nMemory trace (last 3 entries):");
for (const entry of result.memory.slice(-3)) {
  console.log(`  - ${entry.tool}: ${entry.result.slice(0, 80)}...`);
}
