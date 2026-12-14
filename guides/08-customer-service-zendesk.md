[← Back to Chapter 7 — Search orchestration](07-search-orchestration.md)

# 8. Customer service hand-over to Zendesk

The Conversational agent chat widget can hand specific conversation topics over to your Zendesk customer service setup and take the conversation back afterward. This guide is for the Zendesk admin and the developers who set up the hand-over on your side. It covers:

- What to create in Zendesk Admin Center.
- What to send to Bloomreach.
- What shoppers and agents see.
- The limits to know about.

---

## 1. What the hand-over does

The Conversational agent is a shopping assistant built for product discovery and product questions. Orders, returns, and complaints are outside its scope, and you most likely already handle them in Zendesk. The hand-over sends those topics to your existing Zendesk setup through the Sunshine Conversations messaging API.

**Routing is by topic, not by whether a human is needed.** During conversation design, you and Bloomreach agree on a list of topics that belong to Zendesk. For each shopper message, an AI orchestrator decides whether the message falls within one of those topics. If it does, the message goes to Zendesk.

**Zendesk, not the Conversational agent, decides whether a human agent gets involved.** When a conversation reaches Zendesk, the bot you configured there handles it first. That bot might resolve the request itself, or decide that a human is needed and hand over to an agent. Your Zendesk configuration controls that logic. The Conversational agent relays messages in both directions and shows the shopper whether a bot or a human is currently answering.

### What the shopper sees

Everything happens inside the Conversational agent chat window, with no redirect to another page. The shopper sees these status messages:

- **Connecting you to a live agent**: Zendesk passed control to a human, and a human can now answer. The message of your [estimated wait time trigger](#38-show-the-estimated-wait-time) replaces this text when it arrives.
- **Sarah joined the chat · 9:43**: the human agent sent their first message. The name is the agent's name in Zendesk, and their name and profile photo from Zendesk appear with their messages. When another agent takes over the conversation, another such line appears.
- **Sarah left the chat · 9:58**: the session ended on the Zendesk side, and the shopper is back with the Conversational agent.
- **The Live Agent session has ended · 9:58**: the shopper ended the session, or it ended on the Zendesk side before a human agent replied.

During a live session, every message the shopper types goes straight to Zendesk and doesn't pass through the Conversational agent.

Shoppers can't upload files during a Zendesk session.

#### When the shopper ends the chat

The shopper can also end the session with the **End live agent chat** button, which the widget shows while connecting or connected. The Conversational agent then posts a message from the business side into the conversation to tell the agent that the customer left. You choose the wording. The default is "The customer has ended this chat."

What happens to the ticket next depends on whether you configured the [Support API OAuth client](#33-add-a-support-api-oauth-client-optional):

- **With the OAuth client:** the Conversational agent solves the ticket. With one conversation per customer, it does so only after a human agent replied in that live session. With one conversation per live phase, it does so on every ending. The trigger in [3.4](#34-return-control-to-your-ai-agent) then ends the agent's messaging session. The agent can no longer reply in the conversation, and the shopper's next message routed to Zendesk starts a new ticket with your AI agent. If the ticket is unassigned when it's solved, Zendesk assigns it to the admin who created the OAuth client, as it does for any solve.
- **Without the OAuth client:** the agent's session and the ticket stay open after any ending. See [Known limits](#7-known-limits).

With one conversation per customer, if the shopper ends the chat while still waiting for an agent (**Connecting you to a live agent**), the ticket stays open. Zendesk's AI agent doesn't appear to answer a conversation that it escalated and no human picked up. This behavior is observed, not documented by Zendesk. The open, escalated ticket is what brings the shopper's next message to your agents.

With one conversation per live phase, nothing returns to the old conversation. The ticket is solved like any other, and the next hand-off opens a new conversation with your AI agent.

### What the agent sees

Tickets opened through the hand-over have the channel **via Sunshine Conversations API**, not **Messaging**, and start in the AI agent's queue.

A hand-off includes **a summary of the conversation so far**, so the Zendesk side has context from the start. A hand-off on the shopper's first message has none, because there's nothing before it to summarise. The summary is stored in the Sunshine conversation's metadata, in the `clarityContext` field, with a `clarityContextUpdatedAt` timestamp. It's capped at about 3,000 bytes: roughly 3,000 Latin characters, and fewer for other scripts. The summary is only useful if your Zendesk flow reads conversation metadata. If it doesn't, the summary has no effect.

### Choose a conversation mode

You choose one of two modes, and Bloomreach configures it on your Conversational agent.

#### One conversation per customer (default)

A customer has **one** Sunshine conversation, however many chats they open over time. The customer is identified by the ID the widget passes. When the widget is delivered through the weblayer, that ID is stored per browser. The agent therefore sees one continuous thread per browser, across chats and sessions, and the context summary is refreshed at every hand-off. If the previous ticket is still open, a new hand-off joins it instead of opening another one. The same shopper on another device has a different ID, and therefore a different conversation.

A [standalone integration](README.md#standalone-integration-without-a-weblayer) can pass the same ID on every device through [`getCurrentCustomerId`](../reference/widget-config.md#getcurrentcustomerid-string), so the conversation follows the customer across devices. If the customer uses two devices at the same time, each message routed to Zendesk moves the conversation to the device that sent it, and the other device sees its live session end.

#### One conversation per live phase

Every hand-off that doesn't continue a live phase opens a new Sunshine conversation. That includes the first hand-off in a chat, and the next hand-off after every ending, whether the shopper or Zendesk ended the session. No conversation is reused, so the agent sees one thread per live phase, each with its own ticket. An open ticket is never reused, but each customer can have several tickets.

This mode **requires Multi-Conversations to be enabled on the Sunshine app**. See [3.6](#36-enable-multi-conversations-on-the-sunshine-app).

#### Anonymous shoppers and standalone integrations

In both modes, anonymous shoppers (not logged in, with no identity on your site) are handled the same way through the weblayer. They get a random ID that's stored in their browser for as long as the browser keeps the site's data. As with any other shopper, each browser is one Sunshine user.

A standalone integration that leaves `getCurrentCustomerId` unset sends no ID at all. Each chat is then its own Sunshine user, a conversation is reused only within that chat, and no email identity is written from a form.

#### Delay for the first message

In both modes, the first message of each new conversation is held back for **2 seconds** by default. Zendesk hands a new conversation to your AI agent shortly after creating it. If a message arrives before that, the AI agent doesn't process it. It sends only its welcome reply, and Zendesk's conversation log marks the message **Not processed**.

The delay gives the AI agent time to take over, so it answers the shopper's first message. Because the welcome reply arrives during the delay, it appears above the shopper's hand-off message in the chat. Messages in an existing conversation aren't delayed. Bloomreach can change the length of the delay. See [What to hand to Bloomreach](#4-what-to-hand-to-bloomreach).

---

## 2. Prerequisites

- A Zendesk **Suite Professional** plan or higher. Both the Conversations API page and the Conversations integrations page require it.
- For a [standalone integration](README.md#standalone-integration-without-a-weblayer) only: [`getCurrentCustomerId`](../reference/widget-config.md#getcurrentcustomerid-string) must return a random or hashed value, such as a UUID or an HMAC of the account ID, never the raw account ID. The ID gives a chat access to that customer's Sunshine conversation, including the agent's replies. If the value can be guessed, anyone who guesses it can read and continue another customer's support conversation. Through the weblayer, the ID is generated for you.

---

## 3. Set up Zendesk Admin Center

### 3.1 Create an app-scoped Conversations API key

Admin Center offers two kinds of Sunshine key, and only one of them works:

| Created under | Scope | Works |
|---|---|---|
| **Apps and integrations > APIs > Conversations API**, then **Create API key** | App | **Yes** |
| **Apps and integrations > Integrations > Conversations integrations** (the page with the webhook) | Integration | No |

The difference matters for the switchboard. With one conversation per customer, when the shopper ends a live chat, the Conversational agent releases control of the conversation so that the next hand-off starts with your AI agent again. Sunshine refuses that release from an integration-scoped key unless that integration currently holds the conversation. It never does: control is always with the AI agent or the Agent Workspace. An app-scoped key isn't subject to that rule.

With the wrong key, everything else still works, including messages and replies. The problem shows only when a shopper ends a live chat: the Agent Workspace keeps the conversation, and the shopper's next hand-off goes straight back to the human instead of your AI agent. With one conversation per live phase, nothing is ever released, so a wrong key goes unnoticed. Use the app-scoped key anyway, so that switching modes later doesn't break the hand-over.

Copy the **app ID**, the **key ID**, and the **secret**. Bloomreach needs all three.

### 3.2 Create the webhook

Go to **Apps and integrations > Integrations > Conversations integrations** and create an integration with a webhook:

- **Target URL**: Bloomreach provides this URL. It's specific to your project and Conversational agent, so ask for it instead of building it yourself.
- **Custom header**: `x-api-key: <webhook secret>`. Generate the webhook secret (at least 16 characters) with a password generator instead of typing one by hand. Send the same value to Bloomreach.
- **Subscribed events**: exactly these three:

  ```
  conversation:message
  switchboard:passControl
  switchboard:releaseControl
  ```

Every reply from your bot or agents, and every transfer to and from a human, reaches the shopper only through this webhook. Without it, the shopper's messages arrive in Zendesk, but nothing comes back.

The webhook belongs to the conversations integration. The API key from [3.1](#31-create-an-app-scoped-conversations-api-key) is created elsewhere, so replacing the key doesn't affect the webhook.

### 3.3 Add a Support API OAuth client (optional)

The OAuth client enables two features:

- **The shopper's End live agent chat button solves the ticket.** With one conversation per customer, this happens only after a human agent replied in that live session. The trigger in [3.4](#34-return-control-to-your-ai-agent) then ends the agent's messaging session.
- **A form answered in the widget sets the ticket requester's email.** This is typically a *Name + Email* form shown before the hand-off to a human. The requester's name can be set without the client. See [How the email is written](#how-the-email-is-written).

Without the client, the hand-over works as described in the rest of this guide, but the agent's session stays open after the shopper ends the chat. See [Known limits](#7-known-limits).

To create the client, go to **Apps and integrations > APIs > OAuth clients** and click **Add OAuth client**. Set it up as follows:

- Make it a **confidential** client.
- Include `users:read`, `users:write`, `tickets:read`, and `tickets:write` in its allowed scopes. The user scopes are always required. A client with only the user scopes still sets the email, but solving the ticket fails.

Bloomreach requests short-lived access tokens from this client. The token lifetime defaults to 24 hours. To use a different value, tell Bloomreach. Zendesk allows values from 5 minutes to 48 hours.

Why an OAuth client instead of an API token? The Conversations API and the Support API use different credentials, and Zendesk is retiring Support API tokens. Since October 27, 2026, you can't create new ones, and all existing tokens stop working on April 30, 2027.

Send the **client ID** and **client secret** to Bloomreach.

### 3.4 Return control to your AI agent

When the human agent is done, control must return to your AI agent. The Conversational agent's live phase ends when Sunshine reports that the Agent Workspace released the conversation (**Release control**, see [3.5](#35-configure-messaging-settings)). The shopper is then back with the Conversational agent, and their next message routed to Zendesk goes to your AI agent:

- **With one conversation per customer:** in the same Sunshine conversation, as a new session and a new ticket in the AI agent's queue.
- **With one conversation per live phase:** in a new conversation and a new ticket.

Until the release, the chat stays in the live session, and every message the shopper sends lands in the human agent's ticket, even after the ticket is solved.

#### How the messaging session ends

The usual way to return control is to end the ticket's **messaging session** (see [About ending messaging sessions](https://support.zendesk.com/hc/en-us/articles/8009788438042-About-ending-messaging-sessions)). On an account set to **Release control** ([3.5](#35-configure-messaging-settings)), ending the session releases the conversation. A session ends when any of these happen:

- The agent clicks **End session**.
- One of your triggers or automations runs the **Messaging session** action with **End session**.
- **Capacity release** with **End messaging session after conversation becomes inactive** is set up ([3.5](#35-configure-messaging-settings)), and the shopper sends no message for 3 to 15 minutes.
- The ticket is closed. Zendesk's default automation closes a solved ticket after 4 days.

**Submit as Solved** on its own doesn't end the session. When the OAuth client from [3.3](#33-add-a-support-api-oauth-client-optional) is configured, the shopper's **End live agent chat** button solves the ticket (with one conversation per customer, only after a human agent's reply). That solve also ends the session only through the trigger below.

#### Add a trigger that ends the session on solve

You need a trigger that ends the messaging session when a ticket is solved, unless your agents, triggers, or automations always end the session when they finish. With the OAuth client from [3.3](#33-add-a-support-api-oauth-client-optional) configured, only a trigger on **Solved** covers the solve that happens when the shopper ends the chat. Automations run only hourly, and no agent is there to click **End session**.

**Capacity release** doesn't replace the trigger, because a message the shopper sends before it fires still lands in the solved ticket. Waiting for the ticket to close, 4 days after the solve by default, is far too late.

Create the trigger with these settings:

| Setting | Value |
|---|---|
| **Location in Admin Center** | **Objects and rules > Business rules > Triggers**, then **Add trigger** |
| **Conditions** (meet all) | `Ticket > Status category` · **Changed to** · `Solved` |
| **Actions** | `Ticket > Messaging session` · `End session` |

With the trigger in place, the session ends within seconds of the solve, and the AI agent answers the shopper's next message in a new ticket.

### 3.5 Configure messaging settings

Two account settings decide whether an ending on the Zendesk side reaches the shopper. To find them, go to **Messaging** and click **Manage settings**.

- **Turn on Agents can end messaging sessions at any time** (under **Advanced > Ending sessions**). If this setting is off, the ticket still marks the session as ended, but the Agent Workspace doesn't release the conversation, and nothing reaches the Conversational agent. The chat stays in the live session, and every later message from that shopper bypasses the Conversational agent and goes to your Zendesk AI agent. For background, see [Allowing end users to end messaging sessions](https://support.zendesk.com/hc/en-us/articles/10046732687770-Allowing-end-users-to-end-messaging-sessions). The agent-side setting doesn't require Multi-Conversations.
- **Set Conversation control to Release control.** With **Release control**, the shopper's next message goes to the channel's default responder, which is your AI agent. With **Pass control**, the ending hands the conversation to the Agent Workspace's next switchboard integration, which opens a new ticket and doesn't answer the shopper. **Pass control** isn't supported.

Optionally, for tickets the agent never solves, use **Capacity release** on the same settings page. It marks a conversation inactive after 3 to 15 minutes without a message from the shopper (10 by default). If you also select **End messaging session after conversation becomes inactive**, this also ends the session.

### 3.6 Enable Multi-Conversations on the Sunshine app

**Multi-Conversations is required for one conversation per live phase.** In that mode, every live phase opens a new conversation for the same Sunshine user. Without Multi-Conversations, the Sunshine app refuses every conversation after the customer's first one. From the first ending on, and in any later chat from the same customer, every message routed to Zendesk fails, and the shopper sees an error. Choose that mode only for an app that has the feature turned on.

With one conversation per customer, a second conversation for the same customer is needed only in these cases:

- Your own Sunshine channel (Web Widget, WhatsApp, and so on) already opened a conversation for that customer. The Conversational agent never reuses a conversation it didn't open.
- Two Conversational agents, or two projects, share one Sunshine app. Each one opens its own conversation.

If either case applies, enable Multi-Conversations with one conversation per customer too. Otherwise, those customers get the same error on every message routed to Zendesk.

To turn it on, go to the **Messaging** settings page from [3.5](#35-configure-messaging-settings) and open **Multi-conversations**. The page names only the Web Widget and mobile SDKs, but the setting also covers the conversations the Conversational agent opens.

### 3.7 Set up your AI agent

The hand-over goes to the AI agent that's the default responder. To make your AI agent the default, go to **AI > AI agents > AI agents**, open the agent's row actions (**⋮**), and click **Set AI agents as default for all channels**. The list then marks the agent **Default**.

If your AI agent collects details with a form before escalating, read [How form answers reach the ticket](#how-form-answers-reach-the-ticket). The widget answers forms differently from Zendesk's own Web Messenger, and the dialogue needs one extra action to read the answers.

### 3.8 Show the estimated wait time

Zendesk's wait-time banner ("An agent will join you in …", "… waiting ahead of you") appears only in Zendesk's own Web Widget and SDKs, so shoppers in the Conversational agent chat don't see it. Send the estimated wait to them as a message with a messaging trigger. The chat shows that message in place of **Connecting you to a live agent**.

In Admin Center, go to **Objects and rules > Business rules > Messaging triggers** and create a trigger as described in [Using triggers to display estimated wait time in messaging conversations](https://support.zendesk.com/hc/en-us/articles/8009787999514-Using-triggers-to-display-estimated-wait-time-in-messaging-conversations):

- **Channels**: include **Sunshine Conversations API**, the channel that the Conversational agent chat's conversations use.
- **Run trigger**: **When a conversation is added to the queue**.
- **Action**: **Send message to customer**, with text that uses `@wait_time_min` and `@wait_time_max` (in minutes). For example: "An agent will join you in @wait_time_min-@wait_time_max minutes."

The trigger sends nothing when Zendesk has too little data for an estimate: the group needs at least one ticket routed to it in the last seven days. The queue position has no placeholder, so you can't show it.

---

## 4. What to hand to Bloomreach

| Value | Where it comes from | Why Bloomreach needs it |
|---|---|---|
| Zendesk subdomain | The bare subdomain only, in lowercase: `acme` for `acme.zendesk.com`. Never the full host or a URL. | Every call to Zendesk goes to `<subdomain>.zendesk.com`. The integration only sends your credentials to that host. |
| Sunshine app ID | The Conversations API page. See [3.1](#31-create-an-app-scoped-conversations-api-key). | Identifies the Sunshine app whose conversations the hand-over creates and reads. |
| API key ID and secret | The **app-scoped** key from [3.1](#31-create-an-app-scoped-conversations-api-key). | Authenticates the messages the Conversational agent sends to Zendesk, and the release of control when a live chat ends. |
| Webhook secret | The value of the `x-api-key` header from [3.2](#32-create-the-webhook). | Lets the Conversational agent verify that a webhook delivery comes from your Zendesk account. Deliveries with another value are rejected. |
| OAuth client ID and secret | Optional. Send both or neither ([3.3](#33-add-a-support-api-oauth-client-optional)). Include the token lifetime if it isn't 24 hours. | Lets the shopper's ending solve the ticket, so the trigger in [3.4](#34-return-control-to-your-ai-agent) ends the agent's session. With one conversation per customer, this happens only after a human agent replied in that live session. Also lets a form answered in the widget set the ticket requester's email, and writes the name through the same client. See [How the email is written](#how-the-email-is-written). |
| Mode | One conversation per customer (default) or one per live phase. | Decides whether a shopper's next hand-over joins the open ticket or opens a new one. See [Choose a conversation mode](#choose-a-conversation-mode). One conversation per live phase also requires [3.6](#36-enable-multi-conversations-on-the-sunshine-app). |
| AI agent takeover wait | Optional. In milliseconds, from 0 to 10,000. Defaults to 2,000. | How long the first message of a new conversation waits for your AI agent to take over. See [Delay for the first message](#delay-for-the-first-message). Increase it if first messages still get only the welcome reply. Set it to 0 if your channel's default responder isn't an AI agent. |
| Satisfaction survey app | Optional. The app that messages the shopper after the ticket is solved, such as Simplesat, with a survey answered through its link. Bloomreach reads the source name the app posts under from a test conversation. | After a live session ends, nothing Zendesk sends into the conversation reaches the shopper ([Known limits](#7-known-limits)). Messages from the apps listed here are the exception, so the shopper sees the survey while the chat is back with the Conversational agent. |
| End notice text | Optional. The message the agent gets when the shopper ends the chat. Defaults to "The customer has ended this chat." | Posted into the conversation on your behalf. It's the agent's only notice that the customer left, so you might want it in your own words and language. |
| Topics | The list of conversation topics that belong to Zendesk. | This list is the routing rule: a shopper message is handed over when the orchestrator judges that it falls within one of these topics. |

Send these values to your Bloomreach contact, who configures them on your Conversational agent. If any value is invalid, the hand-over is turned off entirely instead of half-working: messages don't go out, and replies don't come back. Share the secrets over a secure channel, not in a ticket or an email.

---

## 5. Supported message types

Your bot or human agents can send several kinds of messages from Zendesk, but only these reach the shopper:

| Zendesk content type | What the shopper sees |
|---|---|
| `text` | An ordinary message bubble. |
| `image` | An image. Any caption appears as a separate message. |
| `file` | A download link. |
| `carousel` | A horizontally scrollable group of cards, each with an image, title, description, and buttons. |
| `form` | A form card with text, email, and select inputs and a **Send** button. Every field must be filled in, and email fields need a valid address. The shopper can still type in the chat input while the form is open, even if the form sets `blockChatInput`. A form with any other field type, or with a field that has no name or label, isn't shown. Only its text arrives, if it has any. |
| `list`, `location`, `formResponse`, `template` | **Nothing.** |

Buttons attached to a message are filtered too:

| Button type | Supported |
|---|---|
| Link types (`link`, `webview`) | ✅ Opens the target URL. |
| Quick reply (`reply`) | ✅ Sends the button label back to Zendesk as the shopper's reply, with the button's payload if it has one. |
| `buy`, `locationRequest`, `postback` | ❌ Not shown. |

Carousel card buttons support only links, never quick replies. This is a limit of the Zendesk specification.

> **Important**
> Unsupported content types are lost without warning. Zendesk shows the message as delivered, but the shopper sees nothing. Keep your AI agent's replies and your agents' macros to the supported types.

### How form answers reach the ticket

Zendesk AI agents use a `form` to collect details before escalating. The typical case is a *Name + Email* form before the hand-off to a human, but the widget handles every form the same way.

On the Zendesk side (AI agents - Advanced), a form is a **structured message template** of type **Forms** (**Launch > CRM Integration > Templates**). A dialogue sends it with these blocks, in this order:

1. An **AI agent message** block that holds the template shorthand (`%{{template:TemplateName}}%`).
2. A **Customer message** block set to **Free text written**.
3. An **Escalation** block.

When a shopper explicitly asks for a human, the AI agent itself routes the request to the **Escalation reply** system reply, so put the form in that dialogue. A custom use case is reached only when its intent is matched.

When the shopper clicks **Send**, the widget does the following for every form:

1. It writes the answers as **conversation metadata**, `{ <field name>: <value> }`. Web Messenger's own submission stores them in the same place. Fields named `name`, `givenName`, and `surname` also update the Sunshine user's profile.
2. It sends a plain text message with one `Label: value` line per field. This message triggers the dialogue's **Free text written** block and moves the dialogue on to the escalation. At the same time, the name fields and `email` update the ticket requester. See [How the name is written](#how-the-name-is-written) and [How the email is written](#how-the-email-is-written).

The answer **doesn't** arrive as a Sunshine `formResponse`, because the Conversations API refuses that content type. As a result, **your dialogue can't reference the answers as session parameters** (`{{Name}}`) the way a dialogue written for Web Messenger does. Read them from the metadata instead:

1. Add a **Get conversation** action.
2. Set **Field to retrieve** to `<Metadata>` and **Key** to the template's field name, and enter a name in **Save as parameter**.
3. From there, reference the parameter as `{{parameter}}`. Don't use the `%{{…}}%` form, which is the template shorthand and resolves to nothing in this context.

Your template must follow these rules:

- Only the fields of the form the agent actually sent are written. A text field is written only within its `maxSize` (128 by default, 256 at most). An email or select answer is written only within 128 characters, and a select answer only if it's one of the field's options. Anything else in the submission is dropped.
- Field names can't be `externalChatId` or start with `clarity`. These names are reserved, and such fields are never written.
- If writing the answers fails on the Zendesk side, the shopper sees an error and can resubmit. The text message is intentionally **not** sent on its own, because it would move the dialogue past the form with nothing to read.

Field names are case-insensitive, so `Name` and `Email` work. A field with any other name, such as `Full name` or `customer_email`, reaches only the conversation metadata.

#### How the name is written

Zendesk sets the requester's **name**, and the ticket subject (*Conversation with …*), from the **Sunshine user's profile** (`givenName` + `surname`). It does this when it creates the Support user at the Sunshine user's first message, and again at the hand-off to an agent. If the profile has no name, the requester gets the placeholder `User <id>`.

The Conversational agent fills the profile from the form before sending the answer, with no extra configuration. A `name` field goes **whole** into `givenName`, without being split on spaces. The **Update user** action uses the same convention, so the two never produce a doubled surname.

Any name part that a submission doesn't include is **cleared**. For example, a template that collects only a first name leaves the requester with only that first name, whatever surname the profile had before. A template with only a `name` field leaves `surname` empty.

Your dialogue can also fill the profile with an **Update user** action (**Sunshine Conversations > Update user**, with `givenName` set to the collected name) in the escalation reply. That action runs after the Conversational agent's write and takes precedence, so the profile is yours to control. **With the Conversational agent widget, add a Get conversation action before Update user**, as described in [How form answers reach the ticket](#how-form-answers-reach-the-ticket), because the answers are only in the conversation metadata.

#### How the email is written

The Conversational agent doesn't write the email to the Sunshine profile, because it would **never reach the requester**. Zendesk ignores an unverified email on a user that has an external ID (see [Requester email is not getting updated](https://support.zendesk.com/hc/en-us/articles/9532993403546)), and every Sunshine user that the hand-over creates has one. Web Messenger's unauthenticated users are different: their profile email does reach the requester.

The only way a typed email reaches the requester is through the [Support API OAuth client](#33-add-a-support-api-oauth-client-optional), whose ID and secret you send to Bloomreach (see [section 4](#4-what-to-hand-to-bloomreach)). With the client configured, the form answer also does the following:

- A `name` field, or `givenName` + `surname`, replaces the Support user's name on every submission, whatever the current name is.
- An `email` field is added as an **unverified** identity. It becomes the primary identity if the user had none, and a secondary one otherwise. Submitting the same address again changes nothing. This includes anonymous shoppers through the weblayer: the identity goes on the Support user for their browser's ID. A standalone integration that sends no customer ID gets no identity.
- An email must be unique across your Support users. Zendesk refuses an email that already belongs to another Support user, which is common for a customer who has emailed you before. It also refuses a value that isn't an email address. In both cases, only the name is written. Nothing is merged or reassigned. The agent sees the answer in the transcript and can merge the profiles manually.

Each different address a customer submits over time is added as another identity, and the Conversational agent never removes any. An address added by mistake, such as a typo or someone else's address, stays with this customer until an agent removes it manually: in the user profile, click **Remove** on the identity. Until then, the real owner's next hand-off has the email refused, and only the name is written.

The requester update is best effort. If the Support API is slow or refuses the update, the shopper's message still goes through, and the answers are still in the transcript.

> **Warning**
> An unverified email is only a claim. Nothing checks that the shopper owns the address, and once it's on this requester, Zendesk refuses it for every other Support user. To allow only verified addresses on requesters, leave the Support API OAuth client unconfigured and use messaging authentication (a JWT-signed email) instead. The shopper's ending then no longer solves the ticket.

---

## 6. Rotate the webhook secret

1. Send the new secret to Bloomreach.
2. Right after, update the `x-api-key` header on the Zendesk webhook.

If you do it in the other order, or wait too long between the steps, Zendesk keeps getting `401` responses. Once it runs out of retries (up to 5 attempts over 15 minutes), replies from that period are lost permanently.

---

## 7. Known limits

### Unsupported message types are lost

Zendesk shows the message as delivered, but the shopper sees nothing. See [Supported message types](#5-supported-message-types).

### The shopper's ending might not end the agent's session

When the shopper clicks **End live agent chat**, the live phase ends for the shopper. In these cases, the agent's messaging session stays open:

- No Support API OAuth client is configured ([3.3](#33-add-a-support-api-oauth-client-optional)), or the client lacks the ticket scopes.
- The trigger from [3.4](#34-return-control-to-your-ai-agent) is missing.
- With one conversation per customer, the shopper ended the chat before a human agent replied.

The session and the ticket stay open until the agent ends the session or, with the trigger in place, solves the ticket. With the client but without the trigger, the ticket is already solved, and only **End session** helps.

What happens to the shopper's next message routed to Zendesk depends on the mode:

- **One conversation per customer:** the message re-enters that conversation and lands in that ticket.
  - If a human agent had replied, that agent answers if they're still active on the ticket. Otherwise, Zendesk's AI agent steps in, in the same ticket, which never moves to the AI agent's queue. When the AI agent takes over is Zendesk's behavior and isn't configurable.
  - If the shopper ended the chat while still at **Connecting you to a live agent**, the message waits for your agents in that ticket. See [When the shopper ends the chat](#when-the-shopper-ends-the-chat).
- **One conversation per live phase:** the next hand-off opens a new conversation and a new ticket. Without the client, the old ticket stays open.

### A human agent's messages after the ending aren't delivered

After a live phase ends, whoever ended it, nothing Zendesk sends into the conversation reaches the shopper until their next message is handed over. Those messages aren't delivered later either. Your AI agent only answers the shopper's messages, so in practice, what's lost is anything a human agent sends after the ending: replies still typed into the ticket, or a later follow-up.

From the next hand-off on, replies arrive again in the same Conversational agent chat. With one conversation per customer, they also arrive in the same Sunshine conversation.

When the shopper ends the chat, the end notice message tells the agent. An ending on the Zendesk side posts nothing into the conversation.

Satisfaction survey messages are the exception. They're delivered when you name the survey app in [section 4](#4-what-to-hand-to-bloomreach), unless the shopper's next hand-off already opened a new conversation (one conversation per live phase). A survey message sent minutes after the ending might appear only when the shopper returns to the page's tab, reloads the page, or sends a message that's handed over to Zendesk again.

### No shared conversation across devices through the weblayer

This applies to one conversation per customer. The ID is stored per browser, so a shopper on another device starts another conversation, and the agent sees one thread per browser. Only a standalone integration that passes the same ID on every device links them. If two such devices are used at the same time, each message routed to Zendesk ends the other device's live session.

### Several threads per customer with one conversation per live phase

Every hand-off after an ending opens another ticket, so the agent sees several threads per customer. Without an OAuth client that has the ticket scopes ([3.3](#33-add-a-support-api-oauth-client-optional)), each ending by the shopper also leaves the previous ticket open.

### Multi-Conversations is required for one conversation per live phase

Without it, every message routed to Zendesk after the customer's first conversation fails for the shopper. See [3.6](#36-enable-multi-conversations-on-the-sunshine-app).

### Account settings control the agent's ending

The settings in [3.5](#35-configure-messaging-settings) decide whether an ending on the Zendesk side works. With **Agents can end messaging sessions at any time** turned off, no ending from the Zendesk side reaches the shopper, and the chat stays live until the shopper ends it. With **Pass control**, the next integration doesn't answer the shopper. You can't detect either problem before the first live chat.

### No file uploads in a Zendesk session

A shopper who needs to show a photo has to describe it instead.

### Conversation metadata is shared

Sunshine caps a conversation's metadata at 4 KB for the whole object. If your own metadata keys leave too little room, the context summary is dropped for that hand-off.

### Only the widget lets the shopper end a live chat

Only the widget offers the end button. The agent can always end the session from Zendesk.

---

## 8. Troubleshoot common issues

Every symptom below shows in the widget or in Zendesk, and you can check most causes in Zendesk Admin Center. When only Bloomreach's logs show the cause, the row says so. In that case, send Bloomreach the time of the failure, including the time zone.

| What you see | Likely cause | What to do |
|---|---|---|
| The webhook's delivery log shows `401 {"error":"invalid api key"}`. | The `x-api-key` header doesn't match the secret Bloomreach has, or the target URL isn't the one Bloomreach gave you. A wrong secret, a URL for another project or agent, and an invalid configuration on the Bloomreach side all return this exact response. A malformed URL returns `400` or `404`. | Compare the header with the secret you sent. After a rotation, check that you followed the order in [section 6](#6-rotate-the-webhook-secret). If both match, ask Bloomreach to check the configuration. Only Bloomreach's logs show which of the three causes applies. |
| Shoppers' messages arrive in Zendesk, but nothing comes back. | The webhook is missing, turned off, or not subscribed to the three events in [3.2](#32-create-the-webhook). | Check the integration's webhook and its event subscriptions. If they're correct, ask Bloomreach. The cause then shows only in Bloomreach's logs. |
| After the shopper ends a live chat, their next hand-off goes straight back to the human instead of the AI agent. | The key is integration-scoped ([3.1](#31-create-an-app-scoped-conversations-api-key)). Or the agent's messaging session is still open, because no OAuth client is configured ([Known limits](#7-known-limits)), the client lacks `tickets:read` or `tickets:write`, or the trigger in [3.4](#34-return-control-to-your-ai-agent) is missing. With one conversation per customer, the shopper might also have ended the chat while still connecting, before any human reply. In that case, the ticket is left open on purpose ([When the shopper ends the chat](#when-the-shopper-ends-the-chat)). | Check where the key was created, the client's scopes ([3.3](#33-add-a-support-api-oauth-client-optional)), and the trigger. If the shopper ended the chat after a human reply and the ticket is still open, a ticket field that your account requires before a solve might have blocked it. Ask Bloomreach: only Bloomreach's logs show the refusal. |
| The agent ended the session or solved the ticket, but the chat never shows that the agent left. | **Agents can end messaging sessions at any time** is off, or the trigger in [3.4](#34-return-control-to-your-ai-agent) is missing, so the solve didn't return control. | Fix the setting or add the trigger. Until then, the shopper can only leave with the widget's own end button. |
| Solving the ticket created a new ticket that nobody answers. | The account uses **Pass control**. | Set **Conversation control** to **Release control** ([3.5](#35-configure-messaging-settings)). |
| A shopper gets an error on every message routed to Zendesk. | The Sunshine app refuses a second conversation for that user, because Multi-Conversations is off while the mode or your own channels need it. | Enable Multi-Conversations on the Sunshine app ([3.6](#36-enable-multi-conversations-on-the-sunshine-app)), or switch to one conversation per customer. If it's already on, ask Bloomreach. Only Bloomreach's logs show the refusal that Zendesk returns. |
| The shopper's first message after a hand-off gets only the AI agent's welcome reply, and repeating the message works. | The message reached the conversation before your AI agent took over. Zendesk's conversation log marks it **Not processed**. | Ask Bloomreach to increase the AI agent takeover wait ([section 4](#4-what-to-hand-to-bloomreach)). |
| A form is answered, but the dialogue doesn't escalate. | The dialogue has no **Free text written** block after the form. | Check the dialogue against [How form answers reach the ticket](#how-form-answers-reach-the-ticket). |
| The dialogue reads no value for one form field. | The field's name is reserved, so its answer isn't written to the conversation metadata. | Rename the field. See [How form answers reach the ticket](#how-form-answers-reach-the-ticket). |
| The requester is named `User <id>`, or the **Update user** action writes nothing. | The **Update user** action references session parameters that the widget's submission doesn't create. | Add a **Get conversation** action that reads `<Metadata>` before it. |
| The requester has no email after a form. | No Support API OAuth client is configured, the address already belongs to another Support user, or a standalone integration sends no customer ID. | Configure the client ([3.3](#33-add-a-support-api-oauth-client-optional)). If another user has the address, the agent can merge the profiles manually. For a standalone integration, set `getCurrentCustomerId`. |
| A message shows as delivered in Zendesk, but the shopper saw nothing. | The content type isn't supported. | Use the types in [section 5](#5-supported-message-types). |
| A human agent's message sent after the live chat ended never reached the shopper. | This is expected after any ending, by the shopper or the agent. Nothing the agent sends into the conversation reaches the shopper until their next hand-off, and it isn't delivered then either ([Known limits](#7-known-limits)). | There's nothing to recover. If the shopper ended the chat, the end notice told the agent. An ending on the Zendesk side posts nothing into the conversation. A follow-up that must reach the customer has to use another channel. |
| A shopper on two devices sees the live session end on one of them. | This is expected with one conversation per customer when a standalone integration passes the same ID on both devices: the other device took over the conversation. | No action needed. See [Choose a conversation mode](#choose-a-conversation-mode). |

---

[← Chapter 7 — Search orchestration](07-search-orchestration.md) · [Chapter 9 — UX readiness checklist →](09-ux-readiness-checklist.md)
