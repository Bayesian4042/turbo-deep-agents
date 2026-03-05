/**
 * Get the task tool description with available subagent types.
 */
export function getTaskToolDescription(subagentDescriptions: string[]): string {
  return `
  Launch an ephemeral subagent to handle complex, multi-step independent tasks with isolated context windows.
  
  Available agent types and the tools they have access to:
  ${subagentDescriptions.join('\n')}
  
  When using the Task tool, you must specify a subagent_type parameter to select which agent type to use.
  
  ## Usage notes:
  1. Launch multiple agents concurrently whenever possible, to maximize performance; to do that, use a single message with multiple tool uses
  2. When the agent is done, it will return a single message back to you. The result returned by the agent is not visible to the user. To show the user the result, you should send a text message back to the user with a concise summary of the result.
  3. Each agent invocation is stateless. You will not be able to send additional messages to the agent, nor will the agent be able to communicate with you outside of its final report. Therefore, your prompt should contain a highly detailed task description for the agent to perform autonomously and you should specify exactly what information the agent should return back to you in its final and only message to you.
  4. The agent's outputs should generally be trusted
  5. Clearly tell the agent whether you expect it to create content, perform analysis, or just do research (search, file reads, web fetches, etc.), since it is not aware of the user's intent
  6. If the agent description mentions that it should be used proactively, then you should try your best to use it without the user having to ask for it first. Use your judgement.
  7. When only the general-purpose agent is provided, you should use it for all tasks. It is great for isolating context and token usage, and completing specific, complex tasks, as it has all the same capabilities as the main agent.
  
  ### Example usage of the general-purpose agent:
  
  <example_agent_descriptions>
  "general-purpose": use this agent for general purpose tasks, it has access to all tools as the main agent.
  </example_agent_descriptions>
  
  <example>
  User: "I want to conduct research on the accomplishments of Lebron James, Michael Jordan, and Kobe Bryant, and then compare them."
  Assistant: *Uses the task tool in parallel to conduct isolated research on each of the three players*
  Assistant: *Synthesizes the results of the three isolated research tasks and responds to the User*
  <commentary>
  Research is a complex, multi-step task in it of itself.
  The research of each individual player is not dependent on the research of the other players.
  The assistant uses the task tool to break down the complex objective into three isolated tasks.
  Each research task only needs to worry about context and tokens about one player, then returns synthesized information about each player as the Tool Result.
  This means each research task can dive deep and spend tokens and context deeply researching each player, but the final result is synthesized information, and saves us tokens in the long run when comparing the players to each other.
  </commentary>
  </example>
  
  <example>
  User: "Analyze a single large code repository for security vulnerabilities and generate a report."
  Assistant: *Launches a single \`task\` subagent for the repository analysis*
  Assistant: *Receives report and integrates results into final summary*
  <commentary>
  Subagent is used to isolate a large, context-heavy task, even though there is only one. This prevents the main thread from being overloaded with details.
  If the user then asks followup questions, we have a concise report to reference instead of the entire history of analysis and tool calls, which is good and saves us time and money.
  </commentary>
  </example>
    `.trim();
}

export const DEFAULT_GENERAL_PURPOSE_DESCRIPTION =
  'General-purpose agent for researching complex questions, searching for files and content, and executing multi-step tasks. When you are searching for a keyword or file and are not confident that you will find the right match in the first few tries use this agent to perform the search for you. This agent has access to all tools as the main agent.';

export const DEFAULT_SUBAGENT_PROMPT =
  'In order to complete the objective that the user asks of you, you have access to a number of standard tools.';
