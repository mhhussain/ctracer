// data/exams/ccar-f/papers/p4.mjs — Mock exam 4 (original content).
export default {
  "paper": {
    "id": "p4",
    "title": "Mock exam 4",
    "blurb": "A law firm's multi-agent case-law research system, a hotel group's reservations and loyalty support agent, an equipment-rental company's maintenance-log extraction pipeline, and a storefront team's Claude Code workflow."
  },
  "scenarios": [
    {
      "id": "p4-s1",
      "archetype": "research",
      "title": "Litigation research memos with traceable authority",
      "setup": "A 300-lawyer litigation firm is building an internal research assistant on the Claude Agent SDK. A coordinator agent takes an attorney's research question and delegates to search subagents (one per source family: appellate case law, statutes and regulations, agency guidance), reading subagents that pull holdings and pinpoint citations from full texts, and a drafting subagent that writes the research memo. Sources come through the firm's licensed MCP server, lexvault, which offers search_opinions, get_opinion_text, search_regulations and check_citator. Partners sign court filings on the strength of these memos.",
      "systems": [
        "Claude Agent SDK (coordinator plus search, reading and drafting subagents)",
        "MCP server lexvault: search_opinions, get_opinion_text, search_regulations, check_citator",
        "Built-in web search for secondary commentary"
      ],
      "constraints": [
        "Every proposition in a memo must trace to a source with citation, pinpoint page, court and decision date",
        "Conflicting authorities must be surfaced to the partner, never resolved silently",
        "Memos are due within four hours of the question",
        "No proposition may rest on an authority that check_citator flags as overruled"
      ]
    },
    {
      "id": "p4-s2",
      "archetype": "support",
      "title": "Hotel reservations and loyalty support agent",
      "setup": "A hotel group with 140 properties runs a guest-support chat agent on the Claude Agent SDK for reservations and its loyalty programme. Custom MCP tools give it find_member, get_reservation, modify_reservation, adjust_points, issue_refund and transfer_to_desk. The agent handles date changes, missing points, billing disputes and cancellations. It may issue refunds of up to $300 on its own; anything larger needs approval from the guest relations desk, whose staff see only the transfer payload, never the chat or tool results. The business wants most chats closed without the desk.",
      "systems": [
        "Claude Agent SDK with PreToolUse and PostToolUse hooks",
        "Custom MCP tools: find_member, get_reservation, modify_reservation, adjust_points, issue_refund, transfer_to_desk"
      ],
      "constraints": [
        "Refunds above $300 require guest relations desk approval",
        "Points may only be changed on a member account verified in the current chat",
        "Desk staff see only the transfer payload and aim to settle each case within 10 minutes",
        "Target: 74% of chats resolved without the desk"
      ]
    },
    {
      "id": "p4-s3",
      "archetype": "extraction",
      "title": "Fleet maintenance records into the fleet database",
      "setup": "An equipment-rental company with 9,000 machines (excavators, scissor lifts, generators) is populating its fleet database from technicians' maintenance records: free-text notes typed on tablets, scanned handwritten job cards and supplier PDF service reports. A pipeline sends each record to Claude with extraction tools and loads the tool inputs into Postgres. Hour-meter readings drive rental billing and service intervals. About 6,000 new records arrive daily, plus a one-off archive of 140,000 older records. Two reviewers can check roughly 320 records a day.",
      "systems": [
        "Claude API with tool use: record_service_event, record_parts_used, record_hour_meter",
        "Message Batches API",
        "Validation code against the fleet database (Postgres)"
      ],
      "constraints": [
        "Hour-meter readings must be at least 99% accurate because they drive billing",
        "New records must be in the database within 34 hours of upload",
        "Values missing from a record must be stored as null, never guessed",
        "Yard staff's pre-hire check must return while the customer waits at the counter"
      ]
    },
    {
      "id": "p4-s4",
      "archetype": "codegen",
      "title": "Storefront feature work with Claude Code",
      "setup": "A seven-person startup builds its storefront with Next.js (App Router), TypeScript and Postgres through Prisma, and uses Claude Code for most feature work. The repository has a root CLAUDE.md, tests colocated as *.test.ts and *.test.tsx across app/, components/ and lib/, payment webhook handlers named *.webhook.ts in several feature folders, and a docs/ folder of human-facing standards. The team wants a shared Postgres MCP server on the staging database, team workflows as skills, and an automated review on every pull request. Contractors join often.",
      "systems": [
        "Claude Code (CLAUDE.md, .claude/rules, skills, plan mode, built-in tools)",
        "Postgres MCP server on staging",
        "claude -p in the CI pipeline"
      ],
      "constraints": [
        "Team conventions must reach anyone who clones the repository, with no manual setup",
        "Prices are stored as integer cents",
        "No destructive database commands may ever run against staging",
        "Database credentials are never committed",
        "The CI review must produce machine-readable findings"
      ]
    }
  ],
  "questions": [
    {
      "id": "p4-q01",
      "paperId": "p4",
      "scenarioId": "p4-s1",
      "domain": "d1",
      "task": "1.2",
      "difficulty": "scenario",
      "type": "single",
      "select": 1,
      "situation": "An associate asks whether a landlord can enforce a liquidated-damages clause after a commercial tenant leaves early. The memo cites eleven appellate decisions, each summarised accurately, but says nothing about the state's commercial-tenancy statute or the two regulations the partner says decide the question. Logs show the coordinator created three subagent tasks, all aimed at appellate case law; the statutes-and-regulations search subagent was never invoked.",
      "prompt": "Where should the team make the fix?",
      "options": [
        {
          "text": "In the case-law search subagent, so its queries also surface statutes and regulations that the opinions happen to cite.",
          "why": "This patches a downstream agent that worked correctly and still misses provisions no opinion cites. The gap began at decomposition."
        },
        {
          "text": "In the drafting subagent, letting it call the statutes search subagent directly whenever it notices a missing source family.",
          "why": "Subagent-to-subagent calls bypass the coordinator hub, and the decomposition would still be wrong for every other question."
        },
        {
          "text": "In the coordinator's decomposition, so each question is split across every relevant source family before any work is delegated.",
          "why": "Correct. The subagents did their assigned work well; whole source families were missing because the coordinator never assigned them."
        },
        {
          "text": "In the drafting subagent, telling it to note missing statutory authority and fill the gap from its own legal knowledge.",
          "why": "Unsourced propositions break the rule that everything traces to a source, and the real gap is upstream."
        }
      ],
      "correct": [
        2
      ],
      "explanation": "When every subagent does its part well but entire categories are absent, the fault lies in how the coordinator decomposed the question. In a hub-and-spoke design the coordinator owns scope partitioning, so the fix is to decompose across the full breadth of source families."
    },
    {
      "id": "p4-q02",
      "paperId": "p4",
      "scenarioId": "p4-s1",
      "domain": "d1",
      "task": "1.3",
      "difficulty": "scenario",
      "type": "multi",
      "select": 2,
      "situation": "Reading subagents return each holding as a record with the proposition, case name, reporter citation, pinpoint page, court and decision date. The coordinator condenses these records into a short narrative paragraph and spawns the drafting subagent with that paragraph plus the attorney's question. Memos state the law correctly, but about a third of propositions lack pinpoint pages and some name the wrong court. Most memos already finish close to the four-hour limit.",
      "prompt": "Which two changes should the team make? (Choose two.)",
      "options": [
        {
          "text": "Pass the reading subagents' records to the drafting subagent intact, as structured data with citation metadata kept separate.",
          "why": "Correct. The metadata existed upstream and was lost when the coordinator turned records into prose."
        },
        {
          "text": "Ask the coordinator for a longer, more detailed narrative summary that mentions page numbers and court names wherever it possibly can.",
          "why": "A longer narrative is still lossy prose that mixes content with metadata, so attribution keeps leaking."
        },
        {
          "text": "State in the drafting prompt that each proposition it returns must carry the citation, pinpoint and court of its source record.",
          "why": "Correct. Only the subagent's final output comes back, so its prompt must say which fields that output has to include."
        },
        {
          "text": "Add a final step that deletes any proposition without a pinpoint before the memo is sent to the partner.",
          "why": "This hides the symptom by throwing away correct law instead of keeping the citations that were already available."
        },
        {
          "text": "Give the drafting subagent get_opinion_text so it can re-read each opinion and recover the missing pinpoint pages for itself.",
          "why": "This repeats the reading work on memos already near the deadline, when the pinpoints were already found and simply not passed on."
        }
      ],
      "correct": [
        0,
        2
      ],
      "explanation": "Subagents see only what they are given, and attribution usually dies when structured findings are flattened into prose during context passing. Pass complete records with metadata kept separate, and tell the receiving subagent exactly which fields its output must carry."
    },
    {
      "id": "p4-q03",
      "paperId": "p4",
      "scenarioId": "p4-s1",
      "domain": "d1",
      "task": "1.3",
      "difficulty": "core",
      "type": "single",
      "select": 1,
      "situation": "In testing, the coordinator never delegates. It calls search_opinions and get_opinion_text itself and drafts the memo in its own context, which overflows on large questions. Three AgentDefinitions are registered under options.agents with clear descriptions, and the coordinator's prompt tells it to delegate. The coordinator's allowedTools list contains only the lexvault tools.",
      "prompt": "What change lets the coordinator delegate to its subagents?",
      "options": [
        {
          "text": "Rewrite the AgentDefinition descriptions so the coordinator can better recognise when each subagent should be used.",
          "why": "The descriptions are already clear; better descriptions cannot help a coordinator that has no way to spawn anything."
        },
        {
          "text": "Add the Task tool to the coordinator's allowedTools so it is able to spawn the subagents defined under options.agents.",
          "why": "Correct. Subagents are spawned through the Task tool, so a coordinator without it cannot delegate however good the definitions are."
        },
        {
          "text": "Remove the lexvault tools from the coordinator so that it has no option left except delegating the work.",
          "why": "Taking tools away does not grant the ability to spawn subagents; the coordinator would simply be unable to do anything."
        },
        {
          "text": "Strengthen the coordinator prompt so it states that searching and reading must always be delegated to subagents.",
          "why": "The prompt already asks for delegation. An instruction cannot supply a tool the agent is not allowed to call."
        }
      ],
      "correct": [
        1
      ],
      "explanation": "A coordinator delegates by calling the Task tool, so Task must be in its allowedTools. Without it, AgentDefinitions and prompt instructions have no effect on whether subagents are spawned.",
      "docsNote": "Current Claude Code and Agent SDK docs name this tool Agent (Task remains an alias), and allowedTools works as an auto-approve list: leaving Agent out sends each spawn to the permission check, which denies it in unattended runs. The exam guide calls it Task; the answer is the same."
    },
    {
      "id": "p4-q04",
      "paperId": "p4",
      "scenarioId": "p4-s1",
      "domain": "d1",
      "task": "1.6",
      "difficulty": "hard",
      "type": "single",
      "select": 1,
      "situation": "The firm uses the system for two kinds of work. Every week it re-checks each authority cited in active briefs: look up the citation, run check_citator, record the status. Separately, partners ask novel questions, such as how courts treat AI-generated evidence, where nobody knows in advance which jurisdictions or bodies of law have addressed the issue. An architect wants a single design for both.",
      "prompt": "Which design fits these two workloads?",
      "options": [
        {
          "text": "A fixed pipeline for both, with novel questions searching every source family in a set order before any drafting starts.",
          "why": "A fixed order cannot follow findings that point to unexpected areas of law, which is the point of a novel question."
        },
        {
          "text": "A fixed sequential pipeline for the weekly re-check, and dynamic decomposition that re-plans from findings for novel questions.",
          "why": "Correct. The re-check has known, identical steps; novel questions have scope that only emerges during the research."
        },
        {
          "text": "Dynamic adaptive decomposition for both workloads, since an adaptive coordinator can handle the routine re-check as well.",
          "why": "Adaptive planning adds unpredictability and debugging cost to work whose steps never change."
        },
        {
          "text": "Dynamic decomposition for the weekly re-check, since some citations will turn out to be overruled, and a fixed pipeline for novel questions.",
          "why": "This reverses the match: an overruled citation is just a recorded status, while novel questions are where scope is unknown."
        }
      ],
      "correct": [
        1
      ],
      "explanation": "Choose decomposition by the task, not by sophistication. Known, repeatable steps suit a fixed sequential pipeline that is consistent and easy to debug; open-ended investigation suits dynamic decomposition that plans from what it finds."
    },
    {
      "id": "p4-q05",
      "paperId": "p4",
      "scenarioId": "p4-s1",
      "domain": "d1",
      "task": "1.7",
      "difficulty": "scenario",
      "type": "single",
      "select": 1,
      "situation": "After a two-hour session in which the research agent gathered and verified the authorities on a non-compete dispute, the partner wants two draft strategies compared: one arguing the clause is void under the state statute, the other arguing it is overbroad and should be narrowed. Both must start from the same verified research, and neither draft should influence the other.",
      "prompt": "How should the team produce the two drafts?",
      "options": [
        {
          "text": "Resume the research session and draft both strategies one after the other in the same conversation.",
          "why": "The second draft would be written with the first in its history, so the two would not be independent."
        },
        {
          "text": "Start two fresh sessions and inject a one-paragraph summary of the research findings into each of them.",
          "why": "A fresh start with a summary is for stale context; a short summary here would drop verified detail both drafts need."
        },
        {
          "text": "Use fork_session to branch twice from the completed research session and draft one strategy in each branch.",
          "why": "Correct. Forking gives two independent branches that share the same verified baseline without seeing each other."
        },
        {
          "text": "Start two fresh sessions and have each one repeat the research from the attorney's original question.",
          "why": "This throws away two hours of verified work, and the two runs may not even reach the same authorities."
        }
      ],
      "correct": [
        2
      ],
      "explanation": "fork_session is for exploring divergent approaches from a shared baseline. Resuming keeps a single line of work, and a fresh start with summary injection is the remedy for stale or cluttered history, not for branching.",
      "docsNote": "In the current Agent SDK a fork is a modifier on resume (resume set to the session ID with fork_session enabled; on the CLI, --resume with --fork-session). The exam guide simply names fork_session."
    },
    {
      "id": "p4-q06",
      "paperId": "p4",
      "scenarioId": "p4-s1",
      "domain": "d1",
      "task": "1.1",
      "difficulty": "core",
      "type": "single",
      "select": 1,
      "situation": "A developer hand-wrote the reading subagent's loop against the Messages API. The loop stops as soon as a response contains a text block. When Claude replies 'I'll pull the full opinion to confirm the pinpoint' together with a get_opinion_text request in the same response, the loop exits and the subagent returns a half-finished record.",
      "prompt": "What should decide when the loop ends?",
      "options": [
        {
          "text": "Stop only when the text contains a completion phrase such as 'research complete' that the prompt tells Claude to write at the very end.",
          "why": "Parsing natural language for a completion phrase is unreliable and is a known loop anti-pattern."
        },
        {
          "text": "Run a fixed ten iterations and return whatever the subagent has gathered when the tenth one finishes.",
          "why": "A cap only guards against a loop that never ends; it says nothing about whether the work is actually finished."
        },
        {
          "text": "Loop while stop_reason is 'tool_use', returning tool results each time, and stop when stop_reason is 'end_turn'.",
          "why": "Correct. stop_reason is the authoritative signal, and a response can hold text and a tool request together."
        },
        {
          "text": "Set tool_choice to 'any' so every response is a tool call and text blocks can no longer end the loop early.",
          "why": "Forcing a tool call on every turn means Claude can never give its final answer; it changes behaviour, not loop control."
        }
      ],
      "correct": [
        2
      ],
      "explanation": "The agentic loop branches on stop_reason: continue on tool_use, finish on end_turn. Checking for a text block fails because Claude often writes a sentence before a tool request in the same response."
    },
    {
      "id": "p4-q07",
      "paperId": "p4",
      "scenarioId": "p4-s1",
      "domain": "d2",
      "task": "2.3",
      "difficulty": "scenario",
      "type": "single",
      "select": 1,
      "situation": "The drafting subagent was given the full lexvault toolset so it could double-check quotations. It now often runs new searches mid-draft and cites authorities that no reading subagent vetted or ran through check_citator. Most of its checks are simple: does this sentence appear in this opinion at this page? Sending every check back through the coordinator adds about 25 minutes per memo and pushes several past the four-hour deadline.",
      "prompt": "How should the drafting subagent's tools be set up?",
      "options": [
        {
          "text": "Keep the full toolset and have the coordinator run check_citator on every authority the finished draft cites.",
          "why": "Unvetted authorities still enter the draft, and a late citator pass does not check that they support the propositions."
        },
        {
          "text": "Keep the full lexvault toolset and add a prompt rule stating that it must never search for new authorities while it is drafting a memo.",
          "why": "A prompt rule is probabilistic and leaves the out-of-role tools in place to be misused."
        },
        {
          "text": "Remove all lexvault tools and keep routing every quotation check through the coordinator, as the design does now.",
          "why": "This stops unvetted citations but keeps the round trips that are already breaking the four-hour deadline."
        },
        {
          "text": "Remove its search tools and give it a narrow verify_quotation tool, sending anything broader back through the coordinator.",
          "why": "Correct. A scoped tool keeps simple checks fast while removing the out-of-role search that lets unvetted authorities in."
        }
      ],
      "correct": [
        3
      ],
      "explanation": "Give each agent only the tools its role needs. When an agent needs a frequent, simple cross-role capability, a narrowly scoped tool (least privilege) is better than either the full toolset or routing every request through the coordinator."
    },
    {
      "id": "p4-q08",
      "paperId": "p4",
      "scenarioId": "p4-s1",
      "domain": "d2",
      "task": "2.2",
      "difficulty": "core",
      "type": "single",
      "select": 1,
      "situation": "search_regulations returns an empty list in two cases: when the state register's API is down, and when a query genuinely matches nothing. A recent memo stated that no regulation addresses the issue, when in fact the register had been unreachable for the hour the search ran.",
      "prompt": "How should search_regulations report these two outcomes?",
      "options": [
        {
          "text": "The outage as a JSON-RPC protocol error from the server, and the no-match as an error result with isRetryable set to false.",
          "why": "The tool ran, so this is not a protocol error, and finding nothing is a valid result, not an error."
        },
        {
          "text": "Both as errors with isRetryable true, so the subagent keeps retrying until the register returns some results.",
          "why": "Retrying a genuine no-match can never succeed; it wastes calls and may end in a false escalation."
        },
        {
          "text": "The outage as an error result (isError true, transient, isRetryable true); a no-match as a successful result with zero results.",
          "why": "Correct. An access failure and a valid empty result mean different things and call for different handling."
        },
        {
          "text": "Both as successful empty results, with a note field added in the outage case for the drafting subagent to read and act on.",
          "why": "This disguises a failure as success; consumers will treat it as an answer, which is exactly what went wrong."
        }
      ],
      "correct": [
        2
      ],
      "explanation": "Tools must distinguish an access failure (the source could not be reached: isError true, transient, retryable) from a valid empty result (the query ran and found nothing: success with zero results). Conflating them produces either pointless retries or gaps reported as answers."
    },
    {
      "id": "p4-q09",
      "paperId": "p4",
      "scenarioId": "p4-s1",
      "domain": "d2",
      "task": "2.4",
      "difficulty": "scenario",
      "type": "single",
      "select": 1,
      "situation": "Search subagents can use the built-in web search as well as lexvault's search_opinions. They mostly pick web search, returning blog posts and firm newsletters instead of the licensed opinions. search_opinions is described only as 'Searches opinions.' The firm wants to keep web search available because commentary often points to authorities worth reading.",
      "prompt": "What is the most direct fix?",
      "options": [
        {
          "text": "Remove web search from the search subagents so that search_opinions is the only search tool they can call.",
          "why": "This throws away the commentary searches the firm explicitly wants to keep."
        },
        {
          "text": "Expand search_opinions' description: what it covers, what it returns, and when to prefer it over web search.",
          "why": "Correct. A sparse MCP tool description loses to a richly described built-in; describing capability and when to use it fixes selection."
        },
        {
          "text": "Add a line to the search subagents' system prompt telling them to always try search_opinions before using any other search tool.",
          "why": "This works around the cause; the model still has almost nothing to tell it what search_opinions does or returns."
        },
        {
          "text": "Move search_opinions to its own MCP server dedicated to case law so it stands apart from the general search tools.",
          "why": "Clients merge every server's tools into one list, so moving it changes nothing about how it is chosen."
        }
      ],
      "correct": [
        1
      ],
      "explanation": "Claude chooses among built-in and MCP tools by reading their descriptions. When an MCP tool is passed over for a built-in, give it a rich description of what it does, what it returns and when it is the better choice, rather than removing tools or adding prompt rules."
    },
    {
      "id": "p4-q10",
      "paperId": "p4",
      "scenarioId": "p4-s1",
      "domain": "d5",
      "task": "5.3",
      "difficulty": "hard",
      "type": "multi",
      "select": 3,
      "situation": "One question needs four search subagents. The agency-guidance subagent's calls to the regulator's website time out repeatedly, while the other three return full results. Today that subagent reports 'no guidance found' and the memo says agencies have not addressed the issue. Partners want memos on time even when one source fails, but never with a gap presented as an answer.",
      "prompt": "Which three changes should the team make? (Choose three.)",
      "options": [
        {
          "text": "Keep returning an empty result for the failed source, but give that subagent less weight when the drafting subagent synthesises the memo.",
          "why": "This is still silent suppression: a failure reported as an empty success, which is the worst error-propagation pattern."
        },
        {
          "text": "Have the agency-guidance subagent retry the timeouts itself, with backoff, before reporting anything to the coordinator.",
          "why": "Correct. Transient failures should be recovered locally where possible, so only unresolved errors propagate."
        },
        {
          "text": "When retries fail, return a structured error with the failure type, queries tried, partial results and alternative sources.",
          "why": "Correct. Structured error context lets the coordinator decide what to do instead of guessing from a generic failure."
        },
        {
          "text": "Abort the whole research run whenever any subagent fails, so that a partner never receives a memo built on incomplete research.",
          "why": "Terminating the workflow discards three good result sets and misses the deadline the partners care about."
        },
        {
          "text": "Have the memo state which source families were fully searched, partly searched or unavailable, and why.",
          "why": "Correct. Coverage annotations stop a gap from reading as a finding while still delivering the memo on time."
        }
      ],
      "correct": [
        1,
        2,
        4
      ],
      "explanation": "Good error propagation recovers locally from transient failures, propagates unresolved ones with structured context (type, what was tried, partial results, alternatives), and annotates coverage in the final output. Silent suppression and whole-pipeline termination are the two anti-patterns."
    },
    {
      "id": "p4-q11",
      "paperId": "p4",
      "scenarioId": "p4-s1",
      "domain": "d5",
      "task": "5.6",
      "difficulty": "scenario",
      "type": "single",
      "select": 1,
      "situation": "Reading subagents find that two federal circuits have reached opposite holdings on whether an arbitration clause in an employee handbook binds the employee. Both decisions are published, recent, and in good standing on check_citator. The drafting subagent currently keeps the more recent decision and leaves the other out of the memo.",
      "prompt": "How should the memo handle these authorities?",
      "options": [
        {
          "text": "Keep only the more recent decision, since newer authority usually reflects the current state of the law.",
          "why": "Choosing silently creates false certainty; a newer decision in another circuit does not overrule the older one."
        },
        {
          "text": "Present both holdings as a circuit split, each with citation, court and date, and leave the choice to the partner.",
          "why": "Correct. Both authorities are credible and current, so the conflict itself is the finding the partner needs."
        },
        {
          "text": "Hold the memo until a partner has decided which decision the firm should rely on, then draft around that choice.",
          "why": "The memo is how the partner learns of the split; holding it delays delivery and still keeps the conflict out of the record."
        },
        {
          "text": "Keep the decision from the circuit with the larger caseload, since it is more likely to persuade other courts.",
          "why": "This is still picking a winner on a proxy, and it hides an authority the partner must know about."
        }
      ],
      "correct": [
        1
      ],
      "explanation": "When credible sources conflict, annotate both with attribution and dates and let the decision-maker choose. Picking the newest, the most authoritative or an average produces false certainty and breaks the requirement to surface conflicts."
    },
    {
      "id": "p4-q12",
      "paperId": "p4",
      "scenarioId": "p4-s1",
      "domain": "d5",
      "task": "5.6",
      "difficulty": "hard",
      "type": "single",
      "select": 1,
      "situation": "A memo on employment claims says a treatise gives the filing deadline as 180 days while the state agency's website gives 300 days, and flags this as a conflict for the partner. The reading records show the treatise edition was published in 2019, the legislature amended the statute in 2023, and the agency page was updated in 2025.",
      "prompt": "What should the research pipeline do with these two figures?",
      "options": [
        {
          "text": "Ask reading subagents for a third source and report whichever deadline most of the sources give.",
          "why": "Majority voting ignores dates; older sources repeating the old figure would outvote the amended law."
        },
        {
          "text": "Report 300 days from the agency page alone, because the most recent source should always take precedence.",
          "why": "Newest-wins as a rule fails when sources genuinely conflict, and here it also drops the dated explanation."
        },
        {
          "text": "Keep presenting the two figures as a conflict, since the firm requires conflicting authorities to be surfaced rather than resolved.",
          "why": "This misreads a temporal change as a contradiction and sends the partner a false conflict to resolve."
        },
        {
          "text": "Report that the 2023 amendment changed the deadline, citing both dated sources and the statute, rather than a conflict.",
          "why": "Correct. The dates show a change over time; reporting it that way keeps every figure sourced and explains the difference."
        }
      ],
      "correct": [
        3
      ],
      "explanation": "Publication and effective dates must travel with every finding, because differing figures often reflect change over time rather than disagreement. With dates in hand, the pipeline can report what changed and when instead of inventing a conflict."
    },
    {
      "id": "p4-q13",
      "paperId": "p4",
      "scenarioId": "p4-s1",
      "domain": "d5",
      "task": "5.1",
      "difficulty": "scenario",
      "type": "single",
      "select": 1,
      "situation": "For large questions, the coordinator concatenates every reading subagent's notes, often around 60 pages, and passes them to the drafting subagent in the order the opinions were read. Holdings from opinions in the middle of the bundle are repeatedly missing from memos, while those near the start and the end are covered well. The bundle fits comfortably within the model's context window.",
      "prompt": "Which change most directly addresses the omissions?",
      "options": [
        {
          "text": "Move the drafting subagent to a model with a larger context window so the whole bundle has room to spare.",
          "why": "The bundle already fits; this is a lost-in-the-middle effect, not a capacity problem."
        },
        {
          "text": "Shuffle the order of the opinions on every run so that no opinion is always placed in the middle.",
          "why": "Shuffling only changes which holdings get lost; memos would still omit material, just unpredictably."
        },
        {
          "text": "Add an instruction telling the drafting subagent to read every page of the notes carefully and completely before it writes the memo.",
          "why": "An instruction to pay attention does not change how position in a long input affects what gets used."
        },
        {
          "text": "Open with a key-holdings summary listing every holding and citation, then give per-opinion detail under clear headings.",
          "why": "Correct. Putting the must-use content at the start counters the model's weaker attention to the middle of long inputs."
        }
      ],
      "correct": [
        3
      ],
      "explanation": "Models use the beginning and end of long inputs more reliably than the middle. The structural fix is to place a summary of key findings first and organise detail under headers, rather than relying on instructions or larger windows."
    },
    {
      "id": "p4-q14",
      "paperId": "p4",
      "scenarioId": "p4-s1",
      "domain": "d4",
      "task": "4.6",
      "difficulty": "scenario",
      "type": "single",
      "select": 1,
      "situation": "To catch unsupported propositions, the drafting subagent is told to re-read its memo at the end of the same session and flag any statement its source does not support. It rarely flags anything, yet partners keep finding propositions whose cited case does not say what the memo claims.",
      "prompt": "What review design will catch more of these errors?",
      "options": [
        {
          "text": "Have the drafting subagent score its confidence in each proposition and flag those it rates below 0.8.",
          "why": "Self-reported confidence is poorly calibrated and comes from the same context that made the mistakes."
        },
        {
          "text": "Send the memo and cited records to a separate reviewer instance, with no drafting context, to check each proposition.",
          "why": "Correct. An independent instance does not share the drafter's reasoning, so it is far less inclined to confirm it."
        },
        {
          "text": "Enable extended thinking in the drafting session so the subagent reasons more carefully when reviewing its own memo.",
          "why": "More reasoning in the same context still starts from the same assumptions that produced the unsupported claims."
        },
        {
          "text": "Strengthen the self-review instruction to 'check every citation with extreme care' and repeat it at the end of the prompt.",
          "why": "Reviewing in the same session carries over the assumptions behind the errors; stronger wording cannot remove that bias."
        }
      ],
      "correct": [
        1
      ],
      "explanation": "A model reviewing its own output in the same session tends to confirm its earlier reasoning. Independent review by a fresh instance that sees only the output and the sources catches substantially more errors."
    },
    {
      "id": "p4-q15",
      "paperId": "p4",
      "scenarioId": "p4-s1",
      "domain": "d4",
      "task": "4.1",
      "difficulty": "hard",
      "type": "single",
      "select": 1,
      "situation": "The reviewer instance is told to 'flag weak authorities.' It flags unpublished trial-court orders in one memo and passes them in the next, and it flags long-settled Supreme Court cases as 'old'. Partners now ignore all reviewer flags, including the accurate ones on overruled cases. Adding 'only flag issues you are highly confident about' made no difference.",
      "prompt": "What should the team change?",
      "options": [
        {
          "text": "Use a larger model as the reviewer, since judging the strength of authority needs deeper legal reasoning.",
          "why": "The inconsistency comes from an undefined standard, which a larger model would interpret just as freely."
        },
        {
          "text": "Ask the reviewer to attach a confidence score to each flag, and show partners only the flags it scores above 0.9 for certainty.",
          "why": "Self-reported confidence is uncalibrated, and the high-confidence wording has already failed."
        },
        {
          "text": "Define explicit flag categories, such as overruled on check_citator or uncitable under local rules, and what to skip, such as age.",
          "why": "Correct. Categorical criteria make the reviewer consistent, and removing noisy flags is what rebuilds partners' trust."
        },
        {
          "text": "Add a second, independent reviewer instance and show partners only the flags on which both reviewers agree after their separate passes.",
          "why": "Two reviewers applying the same vague standard can agree on the same wrong flags; the criteria are the problem."
        }
      ],
      "correct": [
        2
      ],
      "explanation": "Vague qualifiers such as 'weak' or 'high confidence' define nothing, so behaviour varies and false positives erode trust in every category. Replace them with explicit criteria for what to flag and what to skip."
    },
    {
      "id": "p4-q16",
      "paperId": "p4",
      "scenarioId": "p4-s2",
      "domain": "d1",
      "task": "1.4",
      "difficulty": "core",
      "type": "single",
      "select": 1,
      "situation": "The system prompt tells the agent to confirm a guest's identity with find_member, matching the member number and the email on file, before changing anything. In a month of logs, about 7% of adjust_points calls ran on accounts that were never verified in that chat, and twice points were moved on the wrong member's account.",
      "prompt": "What should the team do?",
      "options": [
        {
          "text": "Add few-shot examples to the prompt that show the agent always verifying identity before any change to points.",
          "why": "Examples help consistency but cannot guarantee a rule whose failures move value between accounts."
        },
        {
          "text": "Move the verification instruction to the very top of the system prompt and mark it as mandatory, in capital letters, for every chat.",
          "why": "Stronger wording raises compliance a little but remains probabilistic; some unverified changes will still get through."
        },
        {
          "text": "Review a daily sample of adjust_points calls and reverse any that were made on unverified accounts.",
          "why": "An after-the-fact audit catches some cases late and does nothing to stop the wrong-account changes happening."
        },
        {
          "text": "Make adjust_points require a member verified by find_member in session state, returning an error that says to verify first.",
          "why": "Correct. A programmatic prerequisite gate cannot be skipped, which is what a security and financial rule needs."
        }
      ],
      "correct": [
        3
      ],
      "explanation": "When one failure could cause financial loss or a security breach, enforce the workflow in code rather than in the prompt. A prerequisite gate on the downstream tool makes the required order deterministic."
    },
    {
      "id": "p4-q17",
      "paperId": "p4",
      "scenarioId": "p4-s2",
      "domain": "d1",
      "task": "1.5",
      "difficulty": "scenario",
      "type": "single",
      "select": 1,
      "situation": "issue_refund may run without approval only up to $300. Despite the system prompt, the agent issued four refunds above $300 last week. A developer proposes a PostToolUse hook that spots a refund over the limit and immediately calls a reversal, arguing that it needs no change to the refund tool itself.",
      "prompt": "What should enforce the limit?",
      "options": [
        {
          "text": "A clearer refund rule in the system prompt, backed by a weekly audit of all refunds over $300.",
          "why": "The prompt rule has already failed, and an audit only finds breaches after they have happened."
        },
        {
          "text": "A PreToolUse hook that lowers any amount above $300 to exactly $300 and lets the refund go through.",
          "why": "The guest is silently underpaid and the case never reaches the desk that is supposed to approve the full amount."
        },
        {
          "text": "A PreToolUse hook on issue_refund that denies amounts above $300 and tells the agent to transfer the case for approval.",
          "why": "Correct. A blocked call never runs, and the reason sends the agent down the approval path."
        },
        {
          "text": "The proposed PostToolUse hook that detects an over-limit refund after it is issued and calls a reversal straight away.",
          "why": "PostToolUse runs after the money has moved; the guest sees a refund appear and then vanish."
        }
      ],
      "correct": [
        2
      ],
      "explanation": "PreToolUse hooks run before a tool executes and can block it deterministically; PostToolUse hooks run afterwards and cannot undo side effects. For a hard monetary limit, block before execution and redirect to the approval route."
    },
    {
      "id": "p4-q18",
      "paperId": "p4",
      "scenarioId": "p4-s2",
      "domain": "d1",
      "task": "1.5",
      "difficulty": "scenario",
      "type": "single",
      "select": 1,
      "situation": "get_reservation draws on two property systems. European hotels return dates like 03/04/2027 meaning 3 April; US hotels return 03/04/2027 meaning 4 March. Both return rates in minor units, so 24900 means $249.00. The agent has quoted wrong stay dates and prices a hundred times too high. Neither vendor will change its API.",
      "prompt": "Where should the fix go?",
      "options": [
        {
          "text": "A PreToolUse hook on get_reservation that adds a parameter asking each property system to return ISO 8601 dates.",
          "why": "PreToolUse sees the call, not the result, and the vendor APIs will not accept a new format parameter."
        },
        {
          "text": "A PostToolUse hook on get_reservation that converts dates to ISO 8601 by property region, and rates to decimals with currency.",
          "why": "Correct. PostToolUse runs after the tool and before the model reads the result, which is where normalisation belongs."
        },
        {
          "text": "Few-shot examples, added to the system prompt, of correctly read reservations from European and US hotels.",
          "why": "Examples still rely on the model inferring the region and format on every call; mistakes will continue."
        },
        {
          "text": "A system prompt section explaining each property system's date and currency conventions so that Claude can interpret every result itself.",
          "why": "This leaves the conversion to the model, which is exactly the probabilistic step that is already failing."
        }
      ],
      "correct": [
        1
      ],
      "explanation": "Use PostToolUse hooks to transform tool results deterministically before the model reads them, for example normalising mixed date and currency formats. PreToolUse is for checking or changing a call before it runs."
    },
    {
      "id": "p4-q19",
      "paperId": "p4",
      "scenarioId": "p4-s2",
      "domain": "d1",
      "task": "1.5",
      "difficulty": "hard",
      "type": "single",
      "select": 1,
      "situation": "The brand team wants every reply to a loyalty member to use their tier name, for example 'Welcome back, Gold member.' The system prompt instruction is followed in about 97% of chats, and a miss costs nothing beyond style. An engineer proposes a hook that rejects any reply without the tier name and forces a rewrite, adding a model round trip to affected chats.",
      "prompt": "What is the right approach?",
      "options": [
        {
          "text": "Add few-shot examples until compliance reaches 100%, then stop tracking the miss rate.",
          "why": "Examples can raise compliance but never guarantee it, and dropping tracking removes the only way to see drift."
        },
        {
          "text": "Keep it as a prompt instruction, perhaps with an example, and track misses; reserve hooks for rules that must always hold.",
          "why": "Correct. A low-cost style preference does not justify a deterministic guarantee and the latency it adds."
        },
        {
          "text": "Add the tier name to each find_member result with a PostToolUse hook and require the agent to quote it at the start of every reply.",
          "why": "This adds machinery without enforcing anything; whether the reply uses the name still depends on the model."
        },
        {
          "text": "Build the hook, because brand guidelines are company policy and company policy should always be enforced in code.",
          "why": "Being called policy does not make a style miss costly; the test is whether a single failure justifies a guarantee."
        }
      ],
      "correct": [
        1
      ],
      "explanation": "Hooks are for rules that must hold 100% of the time, such as financial, security or compliance limits. Formatting and tone preferences with acceptable deviation belong in the prompt, where an occasional miss is cheap."
    },
    {
      "id": "p4-q20",
      "paperId": "p4",
      "scenarioId": "p4-s2",
      "domain": "d1",
      "task": "1.4",
      "difficulty": "scenario",
      "type": "single",
      "select": 1,
      "situation": "When a refund exceeds $300 the agent calls transfer_to_desk. Desk staff see only the payload, never the chat or the tool results, and aim to settle each case within 10 minutes. Current payloads read like 'Guest unhappy about charges, please help', and staff spend most of their time re-investigating cases the agent has already worked through.",
      "prompt": "What should the transfer payload contain?",
      "options": [
        {
          "text": "Member ID, confirmation number, what was asked and tried, the root cause, the exact refund amount and a recommended action.",
          "why": "Correct. A self-contained summary lets the desk decide without re-investigating."
        },
        {
          "text": "Member ID, the refund amount requested and the agent's confidence that the refund is justified.",
          "why": "There is no root cause or recommendation, and self-reported confidence tells staff nothing reliable."
        },
        {
          "text": "A reason code chosen from a fixed list, such as BILLING_DISPUTE, so payloads stay short and consistent.",
          "why": "A category label is consistent but says nothing about this case, so staff still re-investigate."
        },
        {
          "text": "The full chat transcript and every raw tool result, so desk staff have all of the available information in one place.",
          "why": "Staff would have to dig through everything to find the decision point, defeating the 10-minute target."
        }
      ],
      "correct": [
        0
      ],
      "explanation": "Because the human cannot see the conversation, a handoff must stand alone: customer identifiers, a summary of the request and steps taken, root cause, the exact amount at stake and a recommended action."
    },
    {
      "id": "p4-q21",
      "paperId": "p4",
      "scenarioId": "p4-s2",
      "domain": "d1",
      "task": "1.4",
      "difficulty": "scenario",
      "type": "single",
      "select": 1,
      "situation": "A verified Platinum member writes in one message: move next week's Lisbon booking back a day, pay for the extra night with points, and explain a $68 room-service charge from last month's Madrid stay. None of the three checks depends on another. The team wants a single reply that settles all three while the guest waits in the chat.",
      "prompt": "How should the agent handle this message?",
      "options": [
        {
          "text": "Treat it as three items, investigate them in parallel with the shared verified context, and send one combined reply.",
          "why": "Correct. Decomposing and investigating in parallel keeps the wait short, and one reply resolves everything."
        },
        {
          "text": "Handle the Lisbon date change now, and ask the guest to open separate new chats for the points payment and the room-service charge.",
          "why": "This fails first-contact resolution and makes the guest repeat themselves twice."
        },
        {
          "text": "Spawn three fresh subagents that each verify the member again before working on their own item.",
          "why": "Repeating a check the member already passed adds delay; the verified context should be shared, not rebuilt."
        },
        {
          "text": "Work through the three items one after another, sending the guest a reply after each one is resolved.",
          "why": "Sequential handling makes the guest wait for the sum of all three and delivers a fragmented answer."
        }
      ],
      "correct": [
        0
      ],
      "explanation": "Multi-concern requests should be decomposed into distinct items, investigated in parallel with shared context, and answered in one unified resolution rather than handled one at a time or pushed into new contacts."
    },
    {
      "id": "p4-q22",
      "paperId": "p4",
      "scenarioId": "p4-s2",
      "domain": "d1",
      "task": "1.1",
      "difficulty": "hard",
      "type": "single",
      "select": 1,
      "situation": "The first version hard-coded a sequence: when get_reservation shows status 'cancelled', always call issue_refund for the deposit. But some cancelled bookings were on non-refundable rates, some guests had already been refunded by the hotel, and some wanted to rebook instead. Refunds above $300 are already blocked by a PreToolUse hook.",
      "prompt": "How should the agent decide what to do after a cancelled status?",
      "options": [
        {
          "text": "Extend the hard-coded sequence with extra branches for non-refundable rates, earlier refunds by the hotel and requests to rebook.",
          "why": "This is still a decision tree that has to anticipate every case and cannot weigh what the guest actually said."
        },
        {
          "text": "Let Claude pick the next tool or reply each turn from the reservation data and the chat, keeping hooks for must-hold rules.",
          "why": "Correct. The right action depends on context the code cannot see; model-driven selection handles it while hooks keep hard limits."
        },
        {
          "text": "Set tool_choice to force issue_refund whenever the status is 'cancelled', then switch back to auto for the next turn.",
          "why": "This hard-codes the same wrong step through tool_choice instead of code."
        },
        {
          "text": "Keep the sequence but add a prompt line telling Claude to offer rebooking before the refund is issued.",
          "why": "The refund would still run every time; the prompt changes the wording, not which tool executes."
        }
      ],
      "correct": [
        1
      ],
      "explanation": "In an agentic loop the model chooses the next action from the full context each turn. Fixed sequences belong only where a rule must hold in every case; elsewhere they break on situations the code never anticipated."
    },
    {
      "id": "p4-q23",
      "paperId": "p4",
      "scenarioId": "p4-s2",
      "domain": "d2",
      "task": "2.1",
      "difficulty": "core",
      "type": "single",
      "select": 1,
      "situation": "The agent has find_member ('Finds member info') and get_reservation ('Gets reservation info'). Guests who write 'can you check confirmation HG-58213?' are often sent to find_member, which fails, and the agent then asks them for a member number. Otherwise both tools work well.",
      "prompt": "What should the team do first?",
      "options": [
        {
          "text": "Put a routing classifier in front of the agent that sends every reservation question on to a separate reservation-only agent instead.",
          "why": "A routing layer is heavy machinery for a problem that clearer descriptions solve at almost no cost."
        },
        {
          "text": "Rewrite both descriptions with input formats (HG- confirmation numbers versus member numbers), outputs and when not to use each.",
          "why": "Correct. Descriptions are the main signal for tool selection, and these two give the model nothing to tell them apart."
        },
        {
          "text": "Add few-shot examples to the system prompt showing confirmation numbers being routed to get_reservation.",
          "why": "Examples cost tokens on every request and work around descriptions that remain uninformative."
        },
        {
          "text": "Merge both tools into a single lookup tool that accepts any identifier and decides which system to query.",
          "why": "Consolidation is a larger change and hides two distinct jobs behind one vague interface."
        }
      ],
      "correct": [
        1
      ],
      "explanation": "Claude picks tools mainly from their descriptions. For two confusable tools in an otherwise healthy toolset, start with the low-effort, high-impact fix: purpose, input formats, examples and explicit boundaries in each description."
    },
    {
      "id": "p4-q24",
      "paperId": "p4",
      "scenarioId": "p4-s2",
      "domain": "d2",
      "task": "2.2",
      "difficulty": "scenario",
      "type": "single",
      "select": 1,
      "situation": "adjust_points refuses any manual credit to an account that received a goodwill credit in the last 30 days. It returns isError true with the message 'Request failed'. The agent treats this as an outage, retries three times, tells the guest the loyalty system is down and transfers the chat to the desk.",
      "prompt": "How should adjust_points report this refusal?",
      "options": [
        {
          "text": "A validation error with isRetryable false, telling the agent to correct the points amount and resubmit.",
          "why": "The input is valid; it is the policy that refuses it, so changing the amount will not help."
        },
        {
          "text": "A transient error with isRetryable true and a suggested delay, so the agent waits for a while before it tries the credit again.",
          "why": "Nothing about the request will change after a delay; the rule will refuse it every time."
        },
        {
          "text": "A successful result with zero points credited, so the agent does not treat a policy outcome as a fault.",
          "why": "Disguising a refusal as success leaves the agent unable to tell the guest what happened or why."
        },
        {
          "text": "A business error: errorCategory business, isRetryable false, and a plain description of the 30-day rule and its end date.",
          "why": "Correct. The agent can then stop retrying and explain the rule to the guest instead of reporting an outage."
        }
      ],
      "correct": [
        3
      ],
      "explanation": "Structured error responses let the agent pick the right recovery. Policy refusals are business errors: not retryable, with an explanation the agent can pass on, or a reason to escalate if the policy allows an exception."
    },
    {
      "id": "p4-q25",
      "paperId": "p4",
      "scenarioId": "p4-s2",
      "domain": "d2",
      "task": "2.4",
      "difficulty": "scenario",
      "type": "single",
      "select": 1,
      "situation": "Before answering most questions about rates or rooms, the agent calls list_properties, then get_room_types for the property, then get_rate_plans, even when a guest only asks what the 'Flex Saver' rate includes. These lookups add several tool calls to most chats. The property, room-type and rate-plan catalogue changes only a few times a year.",
      "prompt": "What should the MCP server provide?",
      "options": [
        {
          "text": "An MCP prompt template for rate questions, telling the agent which of the three lookup tools to call first and in what order.",
          "why": "MCP prompts are reusable instruction templates; the agent would still make the same lookups to get the data."
        },
        {
          "text": "A single get_catalogue tool that returns every property, room type and rate plan in one call.",
          "why": "This still costs a call per chat and floods the context with data for all 140 properties."
        },
        {
          "text": "A tool description note telling the agent to skip list_properties whenever the guest names a property.",
          "why": "It trims one call in some chats but leaves the agent discovering the catalogue by exploration every time."
        },
        {
          "text": "Expose the property, room-type and rate-plan catalogue as an MCP resource the agent can read without exploratory calls.",
          "why": "Correct. A resource shows the agent what data exists before it acts; tools are for actions and parameterised lookups."
        }
      ],
      "correct": [
        3
      ],
      "explanation": "MCP resources give the agent visibility into what data exists, such as catalogues, schemas or document indexes, without exploratory tool calls. Tools act; resources inform."
    },
    {
      "id": "p4-q26",
      "paperId": "p4",
      "scenarioId": "p4-s2",
      "domain": "d2",
      "task": "2.3",
      "difficulty": "scenario",
      "type": "single",
      "select": 1,
      "situation": "To save setup time, the agent was connected to the group's whole operations MCP server: 23 tools for housekeeping, revenue management and rate overrides on top of its six support tools. Since then it has twice called override_rate to 'fix' prices that guests complained about, and its choice among the support tools has become less reliable.",
      "prompt": "What is the best fix?",
      "options": [
        {
          "text": "Give the agent only its support tools, plus a read-only get_published_rate for price checks in place of override_rate.",
          "why": "Correct. A small role-scoped toolset improves selection, and a constrained alternative enforces least privilege."
        },
        {
          "text": "Move the operations tools to a second MCP server so they are listed separately from the support tools.",
          "why": "Clients flatten tools from every server into one list, so the agent sees the same 29 tools."
        },
        {
          "text": "Keep all 29 tools and add a system prompt rule saying that rate tools are reserved for revenue staff.",
          "why": "The out-of-role tools stay available and the oversized toolset keeps degrading selection."
        },
        {
          "text": "Keep all of the tools and add a PreToolUse hook that blocks override_rate, while leaving the other operations tools available.",
          "why": "This stops one tool but leaves 22 irrelevant tools that still make selection among the support tools worse."
        }
      ],
      "correct": [
        0
      ],
      "explanation": "More tools per agent means less reliable selection, and out-of-role tools get misused. Scope each agent to the tools its role needs and replace powerful general tools with constrained alternatives."
    },
    {
      "id": "p4-q27",
      "paperId": "p4",
      "scenarioId": "p4-s2",
      "domain": "d4",
      "task": "4.1",
      "difficulty": "scenario",
      "type": "single",
      "select": 1,
      "situation": "The prompt says 'be generous with goodwill points for loyal guests when something goes wrong.' Audits show near-identical complaints receiving anywhere from 0 to 20,000 points, and finance cannot forecast the cost. The business wants the agent to keep granting goodwill without desk approval for each case.",
      "prompt": "What change will make goodwill offers consistent?",
      "options": [
        {
          "text": "Route every goodwill offer to the desk so that a person chooses the amount each time.",
          "why": "This makes amounts consistent but breaks the requirement that the agent grants goodwill without approval."
        },
        {
          "text": "Have the agent rate its confidence that goodwill is deserved and grant points only when it rates above 0.8.",
          "why": "Self-reported confidence is uncalibrated and still says nothing about how many points to give."
        },
        {
          "text": "Add 'use your best judgement and stay within reason', and require the agent to explain the reasoning behind each offer in the chat.",
          "why": "Another vague qualifier defines nothing; explanations make the variation visible without reducing it."
        },
        {
          "text": "Replace it with explicit criteria: which failures qualify, the points for each tier and failure, and what does not qualify.",
          "why": "Correct. Categorical criteria turn a vague judgement into a repeatable decision that finance can forecast."
        }
      ],
      "correct": [
        3
      ],
      "explanation": "Instructions like 'be generous' or 'use judgement' leave the model to invent the standard on every case. Explicit categorical criteria, ideally with amounts, produce consistent behaviour without adding human steps."
    },
    {
      "id": "p4-q28",
      "paperId": "p4",
      "scenarioId": "p4-s2",
      "domain": "d5",
      "task": "5.2",
      "difficulty": "scenario",
      "type": "multi",
      "select": 2,
      "situation": "The team is checking escalation behaviour against five test chats. The policy documents cover cancellations, refunds, goodwill and points; they say nothing about matching prices that guests find on other booking sites. Each test chat comes from a verified member, and the desk is fully staffed throughout the test.",
      "prompt": "Which two chats should the agent transfer to the desk? (Choose two.)",
      "options": [
        {
          "text": "The agent rates its own confidence at 4 out of 10 on a routine one-night date change.",
          "why": "Self-reported confidence is an unreliable trigger; a routine change within policy should be completed."
        },
        {
          "text": "A guest opens with 'I want to talk to a person' about a simple points correction the agent could finish in a minute.",
          "why": "Correct. When a guest asks for a person, the agent transfers at once rather than first trying to fix the issue itself."
        },
        {
          "text": "A guest is angry about a late check-out fee that the policy lets the agent waive, and is using strong language in the chat.",
          "why": "Frustration alone is not a trigger; the agent can acknowledge it and resolve the case under policy."
        },
        {
          "text": "A guest asks the hotel to match a lower price they found on a third-party booking site for the same room.",
          "why": "Correct. Policy is silent on price matching, so this is a policy gap that needs a human decision."
        },
        {
          "text": "A guest wants a refund on a non-refundable rate booked months ago, which the policy explicitly excludes.",
          "why": "Policy has a documented answer, so the agent declines and explains rather than escalating."
        }
      ],
      "correct": [
        1,
        3
      ],
      "explanation": "The valid escalation triggers are an explicit request for a human, a policy gap or exception, and inability to make progress after a genuine attempt. Sentiment and self-reported confidence are unreliable, and a clear policy answer is applied, not escalated."
    },
    {
      "id": "p4-q29",
      "paperId": "p4",
      "scenarioId": "p4-s2",
      "domain": "d5",
      "task": "5.2",
      "difficulty": "core",
      "type": "single",
      "select": 1,
      "situation": "A guest gives the name 'Daniel Okafor' and asks to move tonight's booking to tomorrow. find_member returns three members with that name; one of them has far more recent activity than the other two. The guest has not yet given a member number, confirmation number or email address in the chat.",
      "prompt": "What should the agent do?",
      "options": [
        {
          "text": "Ask the guest for another identifier, such as the member number, confirmation number or email on file, before acting.",
          "why": "Correct. Ambiguous matches are resolved by asking for something that identifies one record."
        },
        {
          "text": "Show the guest each account's upcoming bookings and let them pick the one that is theirs.",
          "why": "Showing other members' bookings to an unverified guest is a privacy breach."
        },
        {
          "text": "Transfer the chat to the desk, since the agent cannot be certain which of the three accounts is correct.",
          "why": "A quick question settles this; escalating hurts resolution without adding anything."
        },
        {
          "text": "Choose the member with the most recent activity, since tonight's booking is most likely to belong to them.",
          "why": "Guessing by activity risks changing a stranger's booking and exposing their details."
        }
      ],
      "correct": [
        0
      ],
      "explanation": "When a lookup returns several plausible matches, ask for an additional identifier rather than choosing by recency or activity. Picking a record heuristically risks acting on, or disclosing, the wrong customer's account."
    },
    {
      "id": "p4-q30",
      "paperId": "p4",
      "scenarioId": "p4-s2",
      "domain": "d5",
      "task": "5.1",
      "difficulty": "scenario",
      "type": "single",
      "select": 1,
      "situation": "Billing disputes often run past 30 turns, so the app replaces older turns with a running summary. After summarisation the agent has asked the desk to refund 'the disputed amount' for 'a recent stay' instead of $412.60 on confirmation HG-60977, checked out 9 March. Telling the summariser to keep every figure has not fixed it.",
      "prompt": "What should the team change?",
      "options": [
        {
          "text": "Hold amounts, confirmation numbers and dates in a case-facts block kept outside the summary and sent unchanged every turn.",
          "why": "Correct. Transactional facts that are never summarised cannot be lost by summarisation."
        },
        {
          "text": "Summarise more often, so each summary covers fewer turns and has less detail to lose.",
          "why": "Every summary pass is lossy; doing it more often gives exact figures more chances to blur."
        },
        {
          "text": "Stop summarising and send the full transcript on every turn, dropping the oldest turns whenever the context window fills up.",
          "why": "Truncation drops the earliest turns, which is often where the amounts and confirmation numbers were given."
        },
        {
          "text": "Add a system prompt instruction to review the whole conversation for exact figures before any transfer.",
          "why": "The figures are no longer in the conversation once summarised, so there is nothing to review."
        }
      ],
      "correct": [
        0
      ],
      "explanation": "Progressive summarisation drops exact amounts, dates and identifiers. Keep those transactional facts in a persistent case-facts block that is included verbatim in every prompt, so the rest of the history can be summarised safely."
    },
    {
      "id": "p4-q31",
      "paperId": "p4",
      "scenarioId": "p4-s2",
      "domain": "d5",
      "task": "5.2",
      "difficulty": "hard",
      "type": "single",
      "select": 1,
      "situation": "Only 57% of chats close without the desk, against the 74% target. Reviews show the agent transfers simple cases, such as a missing points credit for a completed stay, while it tries to handle cases policy does not cover, such as transferring points to a relative's account. The prompt currently says 'escalate when unsure.'",
      "prompt": "What should the team do first?",
      "options": [
        {
          "text": "Train a separate classifier on past chats to decide which chats should go to the desk.",
          "why": "This is a heavier step to try only after explicit criteria and examples have failed."
        },
        {
          "text": "Add a sentiment model that transfers the chat once the guest's frustration score passes a set threshold.",
          "why": "Frustration does not track case complexity, so this would not move policy gaps to the desk."
        },
        {
          "text": "Have the agent rate its confidence from 1 to 10 on each chat and transfer any chat it rates below 6.",
          "why": "Self-rated confidence is poorly calibrated; it is how simple cases get escalated and hard ones kept."
        },
        {
          "text": "Write explicit escalation criteria into the prompt, with a few example chats to resolve and to transfer and why.",
          "why": "Correct. Clear criteria with contrasting examples fix both directions of miscalibration at low cost."
        }
      ],
      "correct": [
        3
      ],
      "explanation": "A vague rule like 'escalate when unsure' leaves escalation to poorly calibrated judgement. The first fix is explicit escalation criteria plus few-shot examples of when to resolve and when to escalate, before considering classifiers or sentiment signals."
    },
    {
      "id": "p4-q32",
      "paperId": "p4",
      "scenarioId": "p4-s3",
      "domain": "d4",
      "task": "4.3",
      "difficulty": "core",
      "type": "single",
      "select": 1,
      "situation": "The first prototype tells Claude to 'reply with JSON matching this format' and parses the text it returns. Roughly one record in 200 fails to parse because of a trailing comma or an unclosed bracket, and each failure halts that night's load into the fleet database.",
      "prompt": "What change gives the most reliable structure?",
      "options": [
        {
          "text": "Define the extraction as a tool with a JSON schema and have Claude return the data as that tool's input.",
          "why": "Correct. Tool use with a schema removes syntax errors such as stray commas and missing brackets."
        },
        {
          "text": "Add a repair step that fixes common JSON mistakes in the reply before the loader parses it.",
          "why": "This patches symptoms after the fact and will miss malformations the repair rules do not anticipate."
        },
        {
          "text": "Set the temperature to zero so the model reproduces the JSON format the same way every time.",
          "why": "Lower randomness does not guarantee well-formed output, and the same input can still produce a bad reply."
        },
        {
          "text": "Add a line to the prompt stating that the reply must be valid JSON with no trailing commas or comments.",
          "why": "Prompt-based JSON has no guarantee; a firmer instruction lowers the failure rate but does not remove it."
        }
      ],
      "correct": [
        0
      ],
      "explanation": "For machine-consumed output, tool use with a JSON schema is the reliable route: the data arrives as structured tool input rather than free text to parse. Prompt-only JSON is suitable for prototypes, not for a load that must not break."
    },
    {
      "id": "p4-q33",
      "paperId": "p4",
      "scenarioId": "p4-s3",
      "domain": "d2",
      "task": "2.1",
      "difficulty": "core",
      "type": "single",
      "select": 1,
      "situation": "The pipeline began with one tool, process_record ('Processes a maintenance record'), whose input schema accepts service details, parts lines and meter readings in one loose object. Claude often puts parts into the service notes or records the hour-meter value as a parts quantity.",
      "prompt": "How should the tool interface be redesigned?",
      "options": [
        {
          "text": "Split it into record_service_event, record_parts_used and record_hour_meter, each with its own schema and clear boundaries.",
          "why": "Correct. Purpose-specific tools with clear input contracts and boundaries remove the ambiguity behind misplaced values."
        },
        {
          "text": "Keep process_record but validate its output, retrying the extraction whenever a value appears in the wrong field of the object.",
          "why": "Validation catches some errors afterwards but leaves the cause, a vague all-purpose tool, in place."
        },
        {
          "text": "Rename process_record to extract_maintenance_data so the purpose of the tool is clearer to the model.",
          "why": "A new name alone does not separate three different jobs or define what goes where."
        },
        {
          "text": "Keep process_record and add few-shot examples that show where each kind of data belongs in the object.",
          "why": "Examples work around an interface that still invites the confusion on every call."
        }
      ],
      "correct": [
        0
      ],
      "explanation": "Generic tools with vague descriptions lead to misrouted data. Splitting them into purpose-specific tools, each with a clear description and input/output contract, is the interface fix."
    },
    {
      "id": "p4-q34",
      "paperId": "p4",
      "scenarioId": "p4-s3",
      "domain": "d2",
      "task": "2.3",
      "difficulty": "scenario",
      "type": "single",
      "select": 1,
      "situation": "With the three extraction tools offered and tool_choice left at 'auto', about one record in 40 comes back as prose ('This job card appears to describe routine greasing...') with no tool call, and the loader skips it. The kind of record is not known until Claude reads it, and every record must produce structured output.",
      "prompt": "How should tool_choice be set?",
      "options": [
        {
          "text": "Keep 'auto' and resend any record that comes back as text until a tool call is returned.",
          "why": "Retries add cost and latency and still give no guarantee of a tool call."
        },
        {
          "text": "Force record_service_event on every request, since most records contain a service event of some kind.",
          "why": "Forcing one tool fails records that are really parts lists or meter readings."
        },
        {
          "text": "Keep 'auto' and add an instruction to the prompt saying that Claude must always respond by calling one of the three tools.",
          "why": "With 'auto' a text reply remains allowed, so some records will still come back as prose."
        },
        {
          "text": "Set tool_choice to 'any' so Claude must call one of the extraction tools but still chooses the one that fits.",
          "why": "Correct. any guarantees a tool call while leaving tool selection to the model when the record type is unknown."
        }
      ],
      "correct": [
        3
      ],
      "explanation": "tool_choice 'auto' lets the model answer in text; 'any' requires a call to some tool; a named tool forces that tool. When output must always be structured but the right schema depends on the input, use 'any'.",
      "docsNote": "Current tool-use docs list several newer models, and any request using manual extended thinking, as rejecting 'any' and forced tool_choice; the documented route there is 'auto' with strict tool use and prompt guidance. The exam guide's answer is 'any'."
    },
    {
      "id": "p4-q35",
      "paperId": "p4",
      "scenarioId": "p4-s3",
      "domain": "d4",
      "task": "4.3",
      "difficulty": "scenario",
      "type": "single",
      "select": 1,
      "situation": "record_service_event requires machine_id, event_date, hour_meter and technician_id. Many job cards never note the hour meter, and for those the model fills in a value close to the machine's last known reading. A prompt line saying 'never invent readings' changed little, and invented readings go straight into rental billing.",
      "prompt": "What change should the team make?",
      "options": [
        {
          "text": "Put 'never invent readings' at both the start and the end of the prompt so the instruction is reinforced on every request.",
          "why": "The instruction already failed; repeating it does not remove the schema pressure to fill the field."
        },
        {
          "text": "Add a few-shot example of a card with no reading where hour_meter is set to 0.",
          "why": "Zero is a false reading that billing would treat as real; the field needs a way to be empty."
        },
        {
          "text": "Make hour_meter nullable and drop it from required, so a card without a reading yields null, not a guess.",
          "why": "Correct. A required field pressures the model to supply a value; a nullable one gives it an honest way to say absent."
        },
        {
          "text": "Lower the temperature so the model is less likely to produce values that are not on the card.",
          "why": "Temperature does not change the fact that the schema demands a number for every card."
        }
      ],
      "correct": [
        2
      ],
      "explanation": "Making fields required when the source may lack them invites fabrication. Mark such fields nullable and leave them out of required; keep required for values every record genuinely contains."
    },
    {
      "id": "p4-q36",
      "paperId": "p4",
      "scenarioId": "p4-s3",
      "domain": "d4",
      "task": "4.3",
      "difficulty": "hard",
      "type": "single",
      "select": 1,
      "situation": "record_service_event has event_type with the enum values repair, inspection and preventive_service. Customer damage reports, warranty claims and machines found missing from site are all being stored as 'repair', inflating the repair statistics that drive replacement decisions. Some job cards are too vague to tell what was done at all.",
      "prompt": "How should event_type be changed?",
      "options": [
        {
          "text": "Make event_type a free-text string so each technician's own description of the work is kept.",
          "why": "Free text destroys the consistent categories that the replacement statistics depend on."
        },
        {
          "text": "Add damage_report, warranty_claim and missing_machine to the enum and keep the list closed to any other values after that.",
          "why": "The next unforeseen kind will be forced into a wrong value again, and vague cards still have nowhere to go."
        },
        {
          "text": "Add 'other' plus a nullable event_detail field for the specific kind, and 'unclear' for cards too vague to classify.",
          "why": "Correct. 'other' with detail absorbs unexpected kinds, and 'unclear' stops vague cards being forced into a category."
        },
        {
          "text": "Keep the enum and add a prompt rule to choose 'repair' only when parts were actually replaced.",
          "why": "Records that fit none of the values must still be forced into one, so the statistics stay distorted."
        }
      ],
      "correct": [
        2
      ],
      "explanation": "A closed enum forces every input into a listed value. Add an 'other' value paired with a detail field for unanticipated categories, and an 'unclear' value for genuinely ambiguous inputs, so the schema never compels a wrong answer."
    },
    {
      "id": "p4-q37",
      "paperId": "p4",
      "scenarioId": "p4-s3",
      "domain": "d4",
      "task": "4.2",
      "difficulty": "scenario",
      "type": "single",
      "select": 1,
      "situation": "Parts come through well from supplier PDFs that have parts tables, but typed notes such as 'swapped both front idlers, re-tensioned tracks, used 2 of the new seal kits' come back with an empty parts list. The instructions already describe parts extraction in detail, and retrying the same records with the same prompt has not helped.",
      "prompt": "What is the most effective next step?",
      "options": [
        {
          "text": "Add two to four examples of parts taken from narrative notes and from tables, each explaining why the items count.",
          "why": "Correct. Targeted examples covering the failing format teach the model to generalise to narrative text."
        },
        {
          "text": "Send narrative notes to a model with a larger context window so it has room to read them closely.",
          "why": "The notes are short; missing parts in narrative text is not a context-size problem."
        },
        {
          "text": "Resend any record whose parts list comes back empty, using the same prompt and the same input.",
          "why": "A blind retry with nothing new usually repeats the same empty result."
        },
        {
          "text": "Expand the instructions with a full list of part names and the verbs technicians use for replacements.",
          "why": "More instructions have already failed, and no list will cover every way technicians write."
        }
      ],
      "correct": [
        0
      ],
      "explanation": "When detailed instructions still give inconsistent results, especially empty fields for data in an unexpected layout, add a few targeted examples that include the problem format and the reasoning behind each extraction.",
      "docsNote": "The exam guide recommends 2-4 examples; Anthropic's current prompting guidance suggests 3-5. Answer with the guide."
    },
    {
      "id": "p4-q38",
      "paperId": "p4",
      "scenarioId": "p4-s3",
      "domain": "d4",
      "task": "4.4",
      "difficulty": "scenario",
      "type": "single",
      "select": 1,
      "situation": "A validator checks each extraction against the fleet database. When a new hour-meter reading is lower than the last one recorded, or the parts lines do not add up to the card's parts total, the pipeline resends the same record with the same prompt. Fewer than one in ten of these retries comes back corrected.",
      "prompt": "What should a retry request contain?",
      "options": [
        {
          "text": "The original record with one extra line asking Claude to take more care with the meter readings and totals this time round.",
          "why": "A general plea gives no information about which value failed or why."
        },
        {
          "text": "The failed extraction on its own, asking Claude to correct whichever fields look wrong to it.",
          "why": "Without the source document the model cannot check values, and without the error it does not know where to look."
        },
        {
          "text": "The original record, the extraction that failed and the exact validation message, such as 'hour_meter 1,182 is below 1,240'.",
          "why": "Correct. The model needs the source, its previous answer and exactly what was wrong in order to correct it."
        },
        {
          "text": "The original record and prompt again, with the temperature raised so the model produces a different answer.",
          "why": "A different answer is not a better one; without the error the model does not know what to fix."
        }
      ],
      "correct": [
        2
      ],
      "explanation": "Retry with error feedback works when the retry includes the original input, the failed output and the specific validation error. Bare retries usually reproduce the same mistake."
    },
    {
      "id": "p4-q39",
      "paperId": "p4",
      "scenarioId": "p4-s3",
      "domain": "d4",
      "task": "4.4",
      "difficulty": "hard",
      "type": "multi",
      "select": 2,
      "situation": "After two retries with error feedback, five records still fail validation. Reviewer time is scarce, so only records that a further retry can plausibly fix should be retried; the rest go to review or keep null fields. Each retry would again include the record, the failed output and the specific error.",
      "prompt": "Which two records are worth another retry with targeted feedback? (Choose two.)",
      "options": [
        {
          "text": "The meter line reads '1,412 hrs', but the extraction put 1,412 in odometer_km and left hour_meter null.",
          "why": "Correct. The value is in the source and was misplaced; precise feedback can fix it."
        },
        {
          "text": "The card says 'see work order 7718 for parts', and work order 7718 was not included anywhere in the input sent to Claude.",
          "why": "The data lives in a document the model was never given, so this needs a person or the missing document."
        },
        {
          "text": "The scan is torn and the last two digits of the meter reading are missing from the image.",
          "why": "The digits are not in the source; retrying invites a guess on a billing value."
        },
        {
          "text": "Parts lines total 6 but the card states 7; the seventh, a filter, is in a note on page two that was skipped.",
          "why": "Correct. The missing item is in the document, so feedback pointing to the gap can recover it."
        },
        {
          "text": "The technician never recorded the machine's serial number anywhere on the job card or in the attached supplier report.",
          "why": "The information is absent from the source; no retry can supply it, so the field stays null."
        }
      ],
      "correct": [
        0,
        3
      ],
      "explanation": "Retries can fix misplaced values, structural mistakes and missed items that exist in the source. They cannot recover information that is absent, held in an external document, or illegible; those cases go to review or stay null."
    },
    {
      "id": "p4-q40",
      "paperId": "p4",
      "scenarioId": "p4-s3",
      "domain": "d4",
      "task": "4.5",
      "difficulty": "core",
      "type": "single",
      "select": 1,
      "situation": "The archive backfill is sent as Message Batches of 10,000 records each. A developer's loader assumes results come back in submission order and writes each result to the record at the same position. Spot checks show meter readings attached to the wrong machines.",
      "prompt": "How should results be matched to their records?",
      "options": [
        {
          "text": "Submit one record per batch so that each batch result belongs to a record that is already known.",
          "why": "This throws away the point of batching and creates 140,000 batches to track."
        },
        {
          "text": "Sort the results by their completion time before writing them, so that they line up again with the original submission order.",
          "why": "Completion order is not submission order, and neither is guaranteed to match."
        },
        {
          "text": "Ask Claude to repeat the machine ID in its tool output and match results on that value.",
          "why": "A model-generated identifier can be wrong or missing, which is the error being fixed."
        },
        {
          "text": "Give each request a custom_id, such as the record's ID, and match every result to its record by that custom_id.",
          "why": "Correct. custom_id exists to correlate each batch request with its result, whatever order results arrive in."
        }
      ],
      "correct": [
        3
      ],
      "explanation": "Message Batches results are not returned in a guaranteed order. Each request carries a custom_id, and results are matched back to inputs by that ID, which also lets failed items be found and resubmitted."
    },
    {
      "id": "p4-q41",
      "paperId": "p4",
      "scenarioId": "p4-s3",
      "domain": "d4",
      "task": "4.5",
      "difficulty": "scenario",
      "type": "single",
      "select": 1,
      "situation": "Finance wants every extraction moved to the Message Batches API for the 50% saving. The workloads are the one-off 140,000-record archive; daily new records, which must be in the database within 34 hours; and the yard's pre-hire check, where staff photograph the latest job card and need the hour meter while the customer waits.",
      "prompt": "Which workloads should use batch processing?",
      "options": [
        {
          "text": "All three, since batch requests usually finish well within an hour of being submitted.",
          "why": "Batches have no latency guarantee; a customer at the counter cannot depend on typical speed."
        },
        {
          "text": "The archive and the daily records; keep the pre-hire check on synchronous API calls.",
          "why": "Correct. Both latency-tolerant workloads fit batching, while the counter check cannot wait up to 24 hours."
        },
        {
          "text": "Only the pre-hire check, since its volume is smallest and the saving is easiest to measure.",
          "why": "This puts the one blocking workload on batch and keeps the large, tolerant ones at full price."
        },
        {
          "text": "Only the archive, since daily records have a deadline and must therefore stay synchronous.",
          "why": "A 34-hour deadline tolerates batch processing if submissions are scheduled for the 24-hour worst case."
        }
      ],
      "correct": [
        1
      ],
      "explanation": "The Message Batches API is cheaper but can take up to 24 hours with no latency SLA. Use it for latency-tolerant bulk work and keep anything a person is waiting on synchronous."
    },
    {
      "id": "p4-q42",
      "paperId": "p4",
      "scenarioId": "p4-s3",
      "domain": "d4",
      "task": "4.5",
      "difficulty": "hard",
      "type": "single",
      "select": 1,
      "situation": "Daily records are collected and submitted as a batch on a fixed schedule. Each record must reach the fleet database within 34 hours of upload. The team must plan for the 24-hour maximum batch processing time, not the usual speed, and wants to submit batches as rarely as the deadline allows.",
      "prompt": "Which submission schedule should the team use?",
      "options": [
        {
          "text": "Every 8 hours: at worst 8 hours waiting plus 24 hours of processing, which is 32 hours in total.",
          "why": "Correct. The worst case is 32 hours, inside the 34-hour limit, with fewer submissions than any shorter interval."
        },
        {
          "text": "Every 4 hours, to leave the widest possible margin against slow batches.",
          "why": "This meets the deadline but submits twice as often as necessary, against the stated goal."
        },
        {
          "text": "Every 12 hours, which cuts the team to two batch submissions a day instead of three on an 8-hour schedule.",
          "why": "A record uploaded just after a submission could wait 12 plus 24 hours, which is 36 and misses the deadline."
        },
        {
          "text": "Once a day, because batches typically finish within an hour of being submitted.",
          "why": "Planning on typical speed fails the deadline whenever a batch takes near its 24-hour maximum."
        }
      ],
      "correct": [
        0
      ],
      "explanation": "Work back from the deadline using the worst-case processing time: 34 hours minus 24 leaves at most 10 hours of waiting, so the submission interval must be 10 hours or less. Of the options, 8 hours is the least frequent that always meets it."
    },
    {
      "id": "p4-q43",
      "paperId": "p4",
      "scenarioId": "p4-s3",
      "domain": "d5",
      "task": "5.5",
      "difficulty": "hard",
      "type": "multi",
      "select": 3,
      "situation": "On a labelled set of 2,400 records, overall field accuracy is 95.8%, and operations wants to stop reviewing any record the model marks above 0.92 confidence. A breakdown shows typed tablet notes (78% of volume) at 99.2%, but scanned handwritten job cards (15% of volume) at only 84% on hour-meter readings.",
      "prompt": "Which three steps should come before human review is reduced? (Choose three.)",
      "options": [
        {
          "text": "Measure accuracy per record type and per field, and reduce review only for segments that meet the target.",
          "why": "Correct. The aggregate hides a weak segment on the very field that drives billing."
        },
        {
          "text": "Calibrate the model's confidence scores against the labelled set and set per-field thresholds from the results.",
          "why": "Correct. Raw confidence is uncalibrated; 0.92 may mean very different accuracy for different fields."
        },
        {
          "text": "Apply the 0.92 cut-off straight away, since 95.8% overall accuracy is already close to the 99% target for meter readings.",
          "why": "Close in aggregate is not the same as meeting the target, and handwritten cards clearly do not."
        },
        {
          "text": "Keep stratified random sampling of automated records, including high-confidence ones, to catch new error patterns.",
          "why": "Correct. Ongoing sampling across strata measures accuracy over time and catches confident systematic errors."
        },
        {
          "text": "Sample only records below the 0.92 threshold, since high-confidence records have already proved reliable.",
          "why": "Confidently wrong records are exactly what sampling only low-confidence items will never see."
        }
      ],
      "correct": [
        0,
        1,
        3
      ],
      "explanation": "Before automating, validate accuracy by segment and field, calibrate confidence against labelled data to set thresholds, and keep stratified sampling that includes high-confidence output. Aggregate accuracy and raw confidence can both hide systematic failures."
    },
    {
      "id": "p4-q44",
      "paperId": "p4",
      "scenarioId": "p4-s3",
      "domain": "d5",
      "task": "5.5",
      "difficulty": "scenario",
      "type": "single",
      "select": 1,
      "situation": "The two reviewers can check about 320 records a day, but around 800 are routed to review daily. They work in arrival order, so records flagged because the job card contradicts itself (header and body give different meter readings) often wait several days while routine low-risk items are cleared first.",
      "prompt": "How should the review queue be ordered?",
      "options": [
        {
          "text": "In arrival order, with the two reviewers splitting the queue evenly by record type.",
          "why": "An even split ignores risk and leaves conflicting records waiting behind easy ones."
        },
        {
          "text": "By uncertainty: self-contradicting records and the lowest calibrated-confidence records first.",
          "why": "Correct. With limited capacity, review effort should go to the items most likely to be wrong."
        },
        {
          "text": "Highest confidence first, so reviewers can confirm many records quickly and shrink the backlog.",
          "why": "This spends scarce time on the records least likely to contain errors."
        },
        {
          "text": "In random order, so that reviewer time is spread fairly across every record type.",
          "why": "Random order has the same problem as arrival order: high-risk records get no priority."
        }
      ],
      "correct": [
        1
      ],
      "explanation": "When reviewer capacity is limited, prioritise by uncertainty: ambiguous or contradictory sources and low calibrated confidence first. Even splits, arrival order and easy-first ordering waste review time."
    },
    {
      "id": "p4-q45",
      "paperId": "p4",
      "scenarioId": "p4-s3",
      "domain": "d1",
      "task": "1.6",
      "difficulty": "scenario",
      "type": "single",
      "select": 1,
      "situation": "Every record goes through the same steps: extract with the tools, validate against the fleet database, normalise units and dates, then load. A developer proposes replacing this with an agent that inspects each record and decides at run time which steps to perform and in what order, arguing it would be more flexible.",
      "prompt": "What should the team do?",
      "options": [
        {
          "text": "Adopt the adaptive agent, because dynamic decomposition copes with unusual records better than any fixed sequence.",
          "why": "Adaptivity buys nothing when every record needs the same steps, and it makes runs harder to predict and debug."
        },
        {
          "text": "Keep the fixed sequential pipeline, since the steps are known and the same for every record, so runs stay consistent.",
          "why": "Correct. Prompt chaining with fixed steps suits structured, known-step work like this."
        },
        {
          "text": "Collapse extraction, validation, normalisation and loading into one prompt to remove the hand-offs between steps.",
          "why": "Validation against the database needs code between steps, and one large prompt is harder to check and debug."
        },
        {
          "text": "Adopt the adaptive agent only for validation and loading, since those steps depend on what the database holds.",
          "why": "The steps still run in the same order; only their inputs vary, which a fixed pipeline handles."
        }
      ],
      "correct": [
        1
      ],
      "explanation": "Choose decomposition by the task. A fixed sequential pipeline fits work with known, repeatable steps such as extraction; dynamic adaptive decomposition is for open-ended tasks whose steps cannot be known in advance."
    },
    {
      "id": "p4-q46",
      "paperId": "p4",
      "scenarioId": "p4-s4",
      "domain": "d3",
      "task": "3.1",
      "difficulty": "core",
      "type": "single",
      "select": 1,
      "situation": "The team lead set up the team's Claude Code conventions when the company started: prices as integer cents, server actions instead of API routes. In the lead's sessions Claude always follows them. A contractor who just cloned the repository, and two other developers, get decimal prices and new API routes. Everyone is on the same branch.",
      "prompt": "What is the most likely cause?",
      "options": [
        {
          "text": "The other developers' Claude Code has not yet indexed the repository, so it has not read the project files.",
          "why": "Project CLAUDE.md is loaded at session start; there is no indexing step that delays it."
        },
        {
          "text": "The contractor's own user-level CLAUDE.md is overriding the project CLAUDE.md, which has lower precedence.",
          "why": "CLAUDE.md files are concatenated, not ranked, and this would not explain two long-standing developers seeing it too."
        },
        {
          "text": "The conventions are in the lead's user-level ~/.claude/CLAUDE.md, which is not part of the repository.",
          "why": "Correct. User-level files apply only on that person's machine, so nobody else ever loads the conventions."
        },
        {
          "text": "The conventions are in .claude/rules/ without paths frontmatter, so they load only when a matching file is edited.",
          "why": "Rules without paths frontmatter load in every session, and they would be shared through the repository anyway."
        }
      ],
      "correct": [
        2
      ],
      "explanation": "Team conventions belong in project-level configuration (CLAUDE.md or .claude/ in the repository), which every clone receives. When only one person gets the behaviour, the instructions usually sit in that person's user-level file."
    },
    {
      "id": "p4-q47",
      "paperId": "p4",
      "scenarioId": "p4-s4",
      "domain": "d3",
      "task": "3.1",
      "difficulty": "scenario",
      "type": "single",
      "select": 1,
      "situation": "The team keeps its API style guide in docs/api-style.md. Humans read it, and it changes most weeks. The team wants Claude Code to follow it in every session without maintaining a second copy that can drift out of date. The guide is a little over a page long, and nobody wants it to become harder for humans to find or edit.",
      "prompt": "How should the guide be brought into Claude Code's context?",
      "options": [
        {
          "text": "Turn the guide into a skill whose description says to use it for any work on API routes.",
          "why": "A skill loads only when invoked or matched; the team wants the guide applied in every session."
        },
        {
          "text": "Copy the guide into CLAUDE.md and add a CI check that fails whenever the two copies differ.",
          "why": "This keeps a second copy and turns every edit to the guide into a two-file change."
        },
        {
          "text": "Add a line containing @docs/api-style.md to the project CLAUDE.md so the file is imported into it.",
          "why": "Correct. An @path import pulls the file into CLAUDE.md, so there is one source that stays current."
        },
        {
          "text": "Put the guide's repository URL in CLAUDE.md so Claude Code fetches it whenever it needs the conventions.",
          "why": "A URL in CLAUDE.md is just text; nothing is fetched or loaded automatically."
        }
      ],
      "correct": [
        2
      ],
      "explanation": "CLAUDE.md can import other files with @path lines, which keeps shared documents in one place. Imports are inlined, so they help maintenance and modular organisation but do not reduce context size."
    },
    {
      "id": "p4-q48",
      "paperId": "p4",
      "scenarioId": "p4-s4",
      "domain": "d3",
      "task": "3.1",
      "difficulty": "hard",
      "type": "single",
      "select": 1,
      "situation": "Developers reach the staging database through Claude Code. The project CLAUDE.md says 'Never run prisma migrate reset or DROP statements.' Last week a session ran prisma migrate reset against staging while repairing a migration, wiping a day of QA data. The rule must hold for every developer on every run.",
      "prompt": "What should the team do?",
      "options": [
        {
          "text": "Add deny rules for those commands to the committed .claude/settings.json, or a PreToolUse hook, since CLAUDE.md is not enforced.",
          "why": "Correct. Settings permissions and hooks are enforced by the client, which is what a must-hold rule needs."
        },
        {
          "text": "Ask every developer to add the rule to their own ~/.claude/CLAUDE.md so it loads with higher priority.",
          "why": "User-level files do not outrank project files, and relying on each person's setup is not enforcement."
        },
        {
          "text": "Move the rule into .claude/rules/database.md with paths for prisma/** so it loads when migrations are edited.",
          "why": "It would load less often than now, and it would still be guidance rather than a block."
        },
        {
          "text": "Move the rule to the top of CLAUDE.md in capitals and repeat it in a second CLAUDE.md placed inside the prisma/ migrations folder.",
          "why": "CLAUDE.md content arrives as context the model usually follows; louder or repeated wording is still not a guarantee."
        }
      ],
      "correct": [
        0
      ],
      "explanation": "CLAUDE.md is guidance delivered as context, so compliance is likely but not guaranteed. Rules that must always hold go in client-enforced configuration such as permission deny rules in settings.json, or in hooks."
    },
    {
      "id": "p4-q49",
      "paperId": "p4",
      "scenarioId": "p4-s4",
      "domain": "d3",
      "task": "3.2",
      "difficulty": "core",
      "type": "single",
      "select": 1,
      "situation": "The team has a multi-step routine for adding a Prisma migration: generate it, review the SQL, update the seed data and run the affected tests. Every developer and contractor should get it as /new-migration from a fresh clone, and it should take up no context when nobody is using it.",
      "prompt": "Where should the workflow live?",
      "options": [
        {
          "text": "In ~/.claude/skills/new-migration/SKILL.md, set up separately on each developer's and contractor's own machine.",
          "why": "User-level skills are personal; contractors cloning the repository would not get it."
        },
        {
          "text": "In a section of the project CLAUDE.md that lists each step of the migration routine.",
          "why": "CLAUDE.md loads in every session, so the workflow would take up context even when unused."
        },
        {
          "text": "In .claude/skills/new-migration/SKILL.md, committed to the repository so that every clone has it.",
          "why": "Correct. A project skill is shared through git and its body loads only when the skill runs."
        },
        {
          "text": "In .claude/skills/new-migration.md, a single Markdown file committed to the repository.",
          "why": "A flat file directly in .claude/skills/ creates nothing; a skill needs its own folder with SKILL.md."
        }
      ],
      "correct": [
        2
      ],
      "explanation": "On-demand workflows belong in skills (or commands), not in always-loaded CLAUDE.md. Project-scoped skills live under .claude/ in the repository; user-scoped ones under ~/.claude/ stay personal."
    },
    {
      "id": "p4-q50",
      "paperId": "p4",
      "scenarioId": "p4-s4",
      "domain": "d3",
      "task": "3.2",
      "difficulty": "hard",
      "type": "multi",
      "select": 2,
      "situation": "A developer is writing a team /bundle-report skill. It runs next build with bundle analysis, reads the output and summarises the heaviest routes. The analysis prints thousands of lines that currently flood the main session. The skill should only read files and run that one build command; it must never edit code.",
      "prompt": "Which two frontmatter settings meet these needs? (Choose two.)",
      "options": [
        {
          "text": "argument-hint, so the skill asks which route to analyse before it starts the build.",
          "why": "This helps with missing parameters; it does nothing about output volume or editing."
        },
        {
          "text": "paths set to app/**, so the skill is offered only while files under app/ are being edited.",
          "why": "Limiting when the skill is offered neither isolates its output nor stops it editing code."
        },
        {
          "text": "context: fork, so the skill runs in an isolated subagent and only its summary reaches the main session.",
          "why": "Correct. Forking keeps the verbose build output out of the main conversation."
        },
        {
          "text": "A description warning that the build output is very verbose and that the skill should summarise it as briefly as possible.",
          "why": "The description guides when the skill is chosen; the raw output would still land in the main context."
        },
        {
          "text": "allowed-tools limited to Read, Grep, Glob and the next build Bash command.",
          "why": "Correct. Per the exam guide, allowed-tools restricts the tools the skill may use, so it cannot edit files."
        }
      ],
      "correct": [
        2,
        4
      ],
      "explanation": "Skill frontmatter controls how a skill runs: context: fork isolates verbose work in a subagent, and allowed-tools (in the exam guide) limits which tools the skill can use. Descriptions and hints affect selection and input, not execution.",
      "docsNote": "Current Claude Code docs describe allowed-tools as pre-approving the listed tools without blocking others; a hard restriction uses disallowed-tools or permission deny rules. The exam guide treats allowed-tools as the restriction."
    },
    {
      "id": "p4-q51",
      "paperId": "p4",
      "scenarioId": "p4-s4",
      "domain": "d3",
      "task": "3.3",
      "difficulty": "core",
      "type": "single",
      "select": 1,
      "situation": "Tests sit next to their source as *.test.ts and *.test.tsx files in dozens of folders under app/, components/ and lib/. The team has testing conventions (Testing Library queries by role, one factory per model, no snapshot tests) that should load automatically whenever Claude works on a test file and stay out of context otherwise.",
      "prompt": "How should the conventions be configured?",
      "options": [
        {
          "text": "A testing section in the root CLAUDE.md so the conventions are always available.",
          "why": "Root CLAUDE.md loads in every session, including work that never touches a test."
        },
        {
          "text": "A /testing skill that developers run before they start working on tests.",
          "why": "A skill must be invoked or matched; the team wants the conventions applied automatically."
        },
        {
          "text": "A .claude/rules/testing.md file with paths frontmatter listing '**/*.test.ts' and '**/*.test.tsx'.",
          "why": "Correct. A path-scoped rule loads automatically for matching files in any folder, from one place."
        },
        {
          "text": "A CLAUDE.md file in every folder that contains tests, each repeating the same conventions.",
          "why": "Dozens of copies drift apart, and every new test folder needs another one."
        }
      ],
      "correct": [
        2
      ],
      "explanation": "For conventions tied to a file type spread across many directories, use .claude/rules/ files with paths globs. They load when matching files are worked on and avoid both duplication and always-on context."
    },
    {
      "id": "p4-q52",
      "paperId": "p4",
      "scenarioId": "p4-s4",
      "domain": "d3",
      "task": "3.3",
      "difficulty": "scenario",
      "type": "single",
      "select": 1,
      "situation": "Payment webhook handlers are named *.webhook.ts and live in six feature folders. Their idempotency and signature-checking rules currently sit in the root CLAUDE.md, so they load in every session, including pure UI work, and the file has grown hard to maintain. A new feature folder with its own webhook appears most months.",
      "prompt": "Where should these rules go?",
      "options": [
        {
          "text": "In a .claude/rules/webhooks.md file whose paths frontmatter is set to '**/*.webhook.ts'.",
          "why": "Correct. The rules load only when a webhook handler is touched, wherever it lives, including future folders."
        },
        {
          "text": "In the root CLAUDE.md as now, but moved to the end of the file so other content comes first.",
          "why": "They would still load in every session; moving them changes nothing about scope."
        },
        {
          "text": "In a CLAUDE.md inside each of the six feature folders, adding one to each new folder as it appears.",
          "why": "Copies multiply and drift, and someone has to remember to add one for every new feature."
        },
        {
          "text": "In .claude/rules/webhooks.md with no frontmatter, so the rules at least have a file of their own.",
          "why": "Without paths, a rules file loads in every session, exactly like the root CLAUDE.md."
        }
      ],
      "correct": [
        0
      ],
      "explanation": "Path-specific rules (.claude/rules/ with paths globs) scope conventions to the files they concern. A rules file without paths frontmatter is unconditional, and per-directory CLAUDE.md files suit one package, not a pattern repeated across many folders."
    },
    {
      "id": "p4-q53",
      "paperId": "p4",
      "scenarioId": "p4-s4",
      "domain": "d3",
      "task": "3.4",
      "difficulty": "core",
      "type": "single",
      "select": 1,
      "situation": "A developer types 'In plan mode, work out how we should add a wishlist feature' at the normal Claude Code prompt. Claude immediately starts creating files and editing the Prisma schema. The developer wanted a reviewed plan first, because the feature could be built on the existing cart tables or on a new table.",
      "prompt": "Why did this happen, and how should the developer start in plan mode?",
      "options": [
        {
          "text": "Plan mode exists only in headless runs, so the developer should start Claude Code with -p to get a plan without edits.",
          "why": "-p is non-interactive print mode for scripts and CI; it is not plan mode."
        },
        {
          "text": "Typing 'plan mode' in a prompt changes nothing; switch with Shift+Tab, /plan or --permission-mode plan first.",
          "why": "Correct. Plan mode is a session mode, entered through the interface or CLI, not through prompt wording."
        },
        {
          "text": "Plan mode must first be enabled by adding a line such as 'mode: plan' to the project CLAUDE.md.",
          "why": "CLAUDE.md holds instructions, not mode switches; no such setting exists."
        },
        {
          "text": "The request was too short; plan mode switches on automatically only when a prompt describes several files.",
          "why": "Claude Code does not switch modes based on prompt length or content."
        }
      ],
      "correct": [
        1
      ],
      "explanation": "Plan mode reads and proposes without writing until the plan is approved, and it is entered with Shift+Tab cycling, /plan, or --permission-mode plan. Asking for it in prose leaves the session in its normal mode."
    },
    {
      "id": "p4-q54",
      "paperId": "p4",
      "scenarioId": "p4-s4",
      "domain": "d3",
      "task": "3.4",
      "difficulty": "hard",
      "type": "single",
      "select": 1,
      "situation": "Three tasks are queued: (1) a crash in cartTotal() whose stack trace points to a missing null check; (2) multi-currency pricing, touching the Prisma schema, checkout, emails and reports, which could store per-currency prices or convert at display time; (3) raising the free-shipping threshold in config from 5000 to 7500 cents.",
      "prompt": "Which tasks should start in plan mode?",
      "options": [
        {
          "text": "Tasks 1 and 2, because both change code paths that customers rely on during checkout.",
          "why": "Customer impact does not make the null-check fix ambiguous; its cause and location are already known."
        },
        {
          "text": "All three, so that every change is reviewed as a plan before any file is touched.",
          "why": "Planning a known one-line fix or config change adds overhead without reducing any real uncertainty."
        },
        {
          "text": "None of them, because Claude Code will switch into planning by itself if a task turns out to be more complex than expected.",
          "why": "Claude Code does not change modes on its own; work that needs a plan should start in plan mode."
        },
        {
          "text": "Only task 2: it spans many files and has two valid designs, while tasks 1 and 3 are clear and well scoped.",
          "why": "Correct. Plan mode is for ambiguity and multiple approaches, not for small changes whose fix is already clear."
        }
      ],
      "correct": [
        3
      ],
      "explanation": "Choose plan mode for large, multi-file or architectural changes with several valid approaches, and direct execution for well-scoped changes with a known fix. The deciding factor is ambiguity, not how important the code is."
    },
    {
      "id": "p4-q55",
      "paperId": "p4",
      "scenarioId": "p4-s4",
      "domain": "d3",
      "task": "3.5",
      "difficulty": "core",
      "type": "single",
      "select": 1,
      "situation": "A developer asks Claude Code to convert legacy price helpers to the new formatMoney(cents, currency) API. Each run handles them differently: some keep floating-point maths, some round in the wrong place. The developer has already rewritten the instruction twice in more detail, and knows exactly what converted code should look like.",
      "prompt": "What is the quickest way to get consistent results?",
      "options": [
        {
          "text": "Include two or three helpers in the request, each shown as it is now and as it should look once converted.",
          "why": "Correct. Concrete input/output pairs remove the interpretation that prose leaves open."
        },
        {
          "text": "Ask Claude to interview the developer about the formatting rules before it converts anything.",
          "why": "Interviews suit unfamiliar domains; here the developer already knows the exact target output."
        },
        {
          "text": "Convert each helper in a separate session so earlier conversions cannot influence later ones.",
          "why": "Isolation makes each run independent, but each still interprets the same ambiguous prose differently."
        },
        {
          "text": "Rewrite the instruction a third time, defining every term and rounding rule as precisely as possible.",
          "why": "Two detailed rewrites have already failed; more precise prose still depends on interpretation."
        }
      ],
      "correct": [
        0
      ],
      "explanation": "When prose instructions are interpreted inconsistently and the desired output is known, give two or three concrete input/output examples. Examples communicate the transformation more reliably than further refined descriptions."
    },
    {
      "id": "p4-q56",
      "paperId": "p4",
      "scenarioId": "p4-s4",
      "domain": "d3",
      "task": "3.5",
      "difficulty": "scenario",
      "type": "single",
      "select": 1,
      "situation": "Claude Code is implementing applyPromotions(), which stacks percentage and fixed-amount discounts with per-order caps, rounds to whole cents and must never go below zero. Each attempt fixes whichever case the developer last mentioned and breaks another. The developer can list the edge cases but has been reporting failures one by one as they notice them.",
      "prompt": "What approach should the developer switch to?",
      "options": [
        {
          "text": "Ask Claude to add detailed comments explaining each rounding step, so that future changes keep the existing logic intact.",
          "why": "Comments do not detect regressions; the same cases would keep breaking unnoticed."
        },
        {
          "text": "Ask Claude to interview them about the promotion rules before writing any more code.",
          "why": "The developer already knows the rules and the edge cases; the problem is regressions, not missing requirements."
        },
        {
          "text": "Switch to plan mode and have Claude describe the algorithm in prose before it changes the code again.",
          "why": "A prose plan does not stop later edits breaking earlier cases; nothing checks them automatically."
        },
        {
          "text": "Write tests for the edge cases first, then have Claude implement and iterate against the failing tests until they pass.",
          "why": "Correct. A test suite pins every edge case at once and gives precise failure feedback on each iteration."
        }
      ],
      "correct": [
        3
      ],
      "explanation": "For complex transformations with many edge cases, write the tests first and iterate against their failures. Test-driven iteration catches regressions that case-by-case feedback misses."
    },
    {
      "id": "p4-q57",
      "paperId": "p4",
      "scenarioId": "p4-s4",
      "domain": "d3",
      "task": "3.6",
      "difficulty": "scenario",
      "type": "single",
      "select": 1,
      "situation": "The CI job runs claude -p with a review prompt on every pull request and writes a free-text review to the log. A script then has to turn that review into inline GitHub comments with file, line, severity and message, but its regular expressions break whenever the review's wording shifts.",
      "prompt": "How should the CI job be changed?",
      "options": [
        {
          "text": "Add --output-format json and a --json-schema for the findings, then read the validated findings from structured_output.",
          "why": "Correct. Schema-validated JSON gives the script fields to read instead of prose to parse."
        },
        {
          "text": "Add a line to the review prompt asking for each finding on one line in the form 'file:line:severity:message'.",
          "why": "Prompted formats drift, so the script stays fragile; nothing validates the output."
        },
        {
          "text": "Add --append-system-prompt with a sample comment so the free-text output looks more consistent from run to run.",
          "why": "More consistent prose is still prose; the parser remains brittle."
        },
        {
          "text": "Run the review interactively in a CI terminal session so the script can read Claude's replies as they stream.",
          "why": "Interactive mode waits for input and hangs in CI; -p is the right mode already."
        }
      ],
      "correct": [
        0
      ],
      "explanation": "In CI, run Claude Code non-interactively with -p and request machine-readable output: --output-format json, plus --json-schema for validated structure, which arrives in structured_output. That supports inline comments without parsing prose."
    },
    {
      "id": "p4-q58",
      "paperId": "p4",
      "scenarioId": "p4-s4",
      "domain": "d2",
      "task": "2.5",
      "difficulty": "hard",
      "type": "single",
      "select": 1,
      "situation": "A developer needs every call site of formatPrice before deprecating it. The repository has about 1,400 files. lib/money/index.ts re-exports it with 'export { formatPrice as displayPrice }', and some components import displayPrice instead. Bash is not available in this session.",
      "prompt": "Which approach finds every call site?",
      "options": [
        {
          "text": "Read every file under app/, components/ and lib/ so that no call site can possibly be missed.",
          "why": "Reading the whole codebase up front wastes context on files that never mention the function."
        },
        {
          "text": "Grep for formatPrice, Read the barrel files it turns up, then Grep for each exported alias such as displayPrice.",
          "why": "Correct. Incremental search follows the re-export to the alias, then finds callers that use it."
        },
        {
          "text": "Grep once for formatPrice and treat the matching lines as the complete list of call sites.",
          "why": "Components that import displayPrice never mention formatPrice, so they would be missed."
        },
        {
          "text": "Glob for files whose names contain 'price', then Read each of the matching files and look through them for calls to the function.",
          "why": "Glob matches file paths, not contents; callers can live in files with any name."
        }
      ],
      "correct": [
        1
      ],
      "explanation": "Grep searches file contents and Glob matches paths. Build understanding incrementally: find the definition and entry points with Grep, Read what the matches justify (such as barrel files), then Grep again for newly discovered names."
    },
    {
      "id": "p4-q59",
      "paperId": "p4",
      "scenarioId": "p4-s4",
      "domain": "d2",
      "task": "2.4",
      "difficulty": "core",
      "type": "single",
      "select": 1,
      "situation": "The team wants a Postgres MCP server, pointed at the staging database, available to every developer who clones the repository. Each developer has their own database credentials, and credentials must never be committed. A widely used community Postgres server already covers their needs.",
      "prompt": "How should the server be configured?",
      "options": [
        {
          "text": "Add the community server to the project .mcp.json, with the connection string as ${DATABASE_URL} set locally by each developer.",
          "why": "Correct. Project scope shares the server with every clone, and environment variable expansion keeps credentials out of git."
        },
        {
          "text": "Build a custom MCP server that reads credentials from a file that .gitignore excludes.",
          "why": "A custom server is unnecessary when a community server meets the need."
        },
        {
          "text": "Add the server to .mcp.json with a single shared connection string written into it, since the repository is private anyway.",
          "why": "A private repository is still no place for credentials, and shared credentials remove per-user access."
        },
        {
          "text": "Add the server to each developer's ~/.claude.json with that developer's own connection string.",
          "why": "User-level configuration is personal, so new clones would not get the server automatically."
        }
      ],
      "correct": [
        0
      ],
      "explanation": "Team-shared MCP servers go in the project .mcp.json, with secrets supplied through ${VAR} expansion that each developer sets locally. Prefer an established community server for standard integrations such as a database.",
      "docsNote": "Current Claude Code docs describe three MCP scopes (local, project and user), with local and user both stored in ~/.claude.json. The exam guide uses two levels: project (.mcp.json) and user (~/.claude.json)."
    },
    {
      "id": "p4-q60",
      "paperId": "p4",
      "scenarioId": "p4-s4",
      "domain": "d5",
      "task": "5.4",
      "difficulty": "scenario",
      "type": "single",
      "select": 1,
      "situation": "A developer has spent three hours in one Claude Code session mapping the checkout flow before a refactor: which server actions call which Prisma queries, where tax is computed, and that inventory is reserved twice. Claude's answers have started describing 'typical Next.js checkout patterns' instead of the specific files and functions it found earlier.",
      "prompt": "What should the developer do?",
      "options": [
        {
          "text": "Switch to a model with a larger context window so that the earlier findings stay in view for longer.",
          "why": "This is context degradation, not a capacity limit; a bigger window does not stop findings being buried."
        },
        {
          "text": "Start a new session and ask Claude to explore the checkout flow again from the beginning.",
          "why": "Restarting without saving state throws away three hours of findings and will degrade the same way again."
        },
        {
          "text": "Ask Claude to re-read every checkout file at the start of each answer to refresh its memory.",
          "why": "Re-reading adds even more verbose output to the context, which is what buried the findings."
        },
        {
          "text": "Have Claude write its key findings (files, call chain, the double reservation) to a scratchpad file and keep referring to it.",
          "why": "Correct. Persisting findings outside the conversation keeps them precise as verbose tool output piles up."
        }
      ],
      "correct": [
        3
      ],
      "explanation": "In long exploration sessions, verbose tool output buries earlier specific findings and answers turn generic. Record key findings in a scratchpad file (and delegate verbose exploration to subagents) rather than relying on larger windows or restarts."
    }
  ]
}
