---
name: crossfire
description: Pressure-test a proposed app feature from the user, mobile engineering and operations perspectives before building it.
---

# Challenge the plan

Write down the proposed behavior and the riskiest assumption. Review it from three perspectives in the current conversation.

- As a first-time user, what would confuse me, hide an action or lose my work?
- As a mobile engineer, what happens with a slow device, offline write, permission denial, keyboard, rotation, backgrounding or old client?
- As the person responsible for data and cost, who can read this record, who pays per action and how do we undo it?

Give each objection a concrete example. Rank by impact and likelihood. Propose a small experiment that could change the decision. Compare alternatives using the same criteria. Record the chosen tradeoff and a regression test. Keep private project material in the current workspace.
