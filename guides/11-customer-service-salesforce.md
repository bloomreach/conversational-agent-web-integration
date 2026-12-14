[← Back to Chapter 10 — Mobile AI Mode](10-mobile-ai-mode.md)

# 11. Customer service hand-over to Salesforce

The Conversational agent chat widget can hand specific conversation topics over to your Salesforce customer service setup: your Agentforce agent and your human agents. This guide is for the Salesforce admin and the developers who set up the hand-over on your side. It covers:

- What shoppers and agents see.
- What to send to Bloomreach.
- The limits to know about.

---

## 1. What the hand-over does

The Conversational agent is a shopping assistant built for product discovery and product questions. The hand-over sends topics outside its scope, such as orders and returns, to a Messaging for In-App and Web channel of yours, through the Messaging for In-App and Web API.

**Routing is by topic, not by whether a human is needed.** During conversation design, you and Bloomreach agree on a list of topics that belong to Salesforce. For each shopper message, an AI orchestrator decides whether the message falls within one of those topics. If it does, the message goes to Salesforce. The orchestrator also sees the conversation so far, so a reply to your agent's question, such as a name it asked for, goes to Salesforce too.

**Salesforce, not the Conversational agent, decides whether a human agent gets involved.** Your channel's routing and your Agentforce agent decide who answers, and when the conversation is transferred to your human agents. The Conversational agent relays messages in both directions and shows the shopper whether a bot or a human is currently answering.

### What the shopper sees

Everything happens inside the Conversational agent chat window, with no redirect to another page. The shopper sees these status messages:

- **Connecting you to a live agent**: your agent transferred the conversation, or a human agent joined it.
- **Connected to a live agent**: the human agent sent their first message.
- **The Live Agent session has ended**: the human agent ended the conversation, the shopper ended it, or the human agent left it and Salesforce gave it back to your bot.

From the transfer on, every message the shopper types goes straight to Salesforce and doesn't pass through the Conversational agent. Shoppers can't upload files.

The shopper can end the session with the **End live agent chat** button, which the widget shows while connecting or connected. The Conversational agent then closes the Salesforce conversation. Once the conversation is closed, on either side, the shopper's next message routed to Salesforce opens a new one. When a human agent leaves and Salesforce gives the conversation back to your bot, it stays open, and the next message routed to Salesforce goes on in it.

In [hooks](../reference/hooks.md#externalagentrespond) and analytics events, the hand-over's `agent_name` is `'salesforce'`.

### What the agent sees

Each chat opens its own conversation, as an anonymous messaging user. The Conversational agent passes no name or email.

Salesforce hasn't seen what the shopper said to the Conversational agent. A **summary of the conversation so far** therefore goes in front of the shopper's message, as `[Earlier conversation: …]`:

- on the first message of a new Salesforce conversation, unless it's the chat's first message, since there's nothing earlier to summarise;
- whenever the shopper comes back to Salesforce after the Conversational agent answered in between.

Your bot reads the summary as part of the shopper's message, and your human agents see it in the transcript.

---

## 2. Prerequisites

- A **Messaging for In-App and Web** channel.
- An **Embedded Service deployment** of the type **Custom Client** on that channel. A deployment of the type **Web** is refused by the API.

---

## 3. What to hand to Bloomreach

| Value | Format | Why Bloomreach needs it |
|---|---|---|
| Org ID | The 15- or 18-character ID | Identifies your org to the Messaging API. |
| Deployment API name | The API name of the Custom Client deployment | The conversations open on this deployment's channel. |
| SCRT URL | `https://acme.my.salesforce-scrt.com`, or `https://acme--uat.sandbox.my.salesforce-scrt.com` for a sandbox, without a path or trailing slash | Every call to Salesforce goes to this host. |
| Topics | The list of conversation topics that belong to Salesforce | This list is the routing rule: a shopper message is handed over when the orchestrator judges that it falls within one of these topics. Include a topic for a request to talk to a human, or such a request may stay with the Conversational agent. |

None of these values is a secret. Send them to your Bloomreach contact, who configures them on your Conversational agent.

---

## 4. Supported message types

The shopper sees the text of a message. A message with choices shows its text without the choices. Anything else a message carries isn't shown, and a message without text shows nothing, without warning.

---

## 5. Known limits

### Only text

See [Supported message types](#4-supported-message-types).

### A bot answers first

The channel must route a new conversation to a bot, such as your Agentforce agent. A channel that routes new conversations straight to a queue of human agents isn't supported.

### No sign of the queue

While the shopper waits for a human agent, the widget shows no wait time and no queue position. When nobody accepts the conversation, the chat shows **Connecting you to a live agent** until the shopper ends it or Salesforce ends the conversation.

### A late greeting is shown

The greeting your bot sends when a conversation opens isn't shown when it arrives before the shopper's message. A bot that greets later shows its greeting above its answer.

### A conversation lasts six hours

Salesforce's anonymous access to a conversation lasts six hours. The shopper's next message after that opens a new conversation, with a summary.

### Routing until the transfer

Until your agent transfers the conversation, each shopper message is routed by topic again. A message that doesn't fit your topics, and doesn't answer your agent's question, goes to the Conversational agent, and your agent doesn't see it.

---

## 6. Troubleshoot common issues

| What you see | Likely cause | What to do |
|---|---|---|
| Every message routed to Salesforce gets an error that starts with `Salesforce access token request failed`. | The deployment isn't of the type **Custom Client**, or the org ID or deployment API name is wrong. | Check the deployment's type and the values you sent ([section 3](#3-what-to-hand-to-bloomreach)). |
| Messages about your topics are answered by the Conversational agent. | The topic list doesn't cover them, or the hand-over isn't configured. | Ask Bloomreach to check the topics and the configuration. |
| A request to talk to a human is answered by the Conversational agent. | No topic covers it. | Add a topic for it ([section 3](#3-what-to-hand-to-bloomreach)). |
| The chat says the live chat ended, but the human agent didn't end it. | The human agent left the conversation, for example by logging out, and Salesforce gave it back to your bot. | No action needed. The shopper's next message routed to Salesforce goes to your bot. |
| Your bot's greeting appears above its answer. | The greeting came after the shopper's message ([Known limits](#5-known-limits)). | No action needed. |
| Your agent's options or buttons are missing. | The message type isn't supported. | See [Supported message types](#4-supported-message-types). |

---

[← Chapter 10 — Mobile AI Mode](10-mobile-ai-mode.md) · [Back to Getting Started →](README.md)
