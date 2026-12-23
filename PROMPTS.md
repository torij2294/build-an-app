# How to plan an app together

**For the AI agent.** Use [Matt Pocock’s grill-me skill](https://skills.sh/mattpocock/skills/grill-me) to work through the plan with the user. [Install it alongside Expo Skills](recommendations/setup.md#2-give-the-agent-the-instructions) if supported. You can also run this conversation directly. Ask one, listen to the answer and let it change what you ask next. Skip anything the user already told you. If they’re unsure, give them a concrete recommendation they can react to. Never send them this whole list as homework.

## 1. Find the first useful thing

Start with “What do you want to be able to do when you open your app?”

Here's how the next few turns could go.

> **User**  I want to track my workouts.
>
> **Agent**  Imagine you’ve just walked into the gym. What do you want to see first?
>
> **User**  What I lifted last time. I always forget.
>
> **Agent**  Let’s put the last weight right next to the box where you log today’s set. Do you want to find that history if you switch phones?
>
> **User**  Yes, but I don’t want to sign up before I’ve even tried it.
>
> **Agent**  Then let’s try the first set without an account and offer sign-in when you want to sync. We’ll need to check that signing in keeps the set you already logged. Which phone will you try it on first?

The last answer changes the plan. A guest needs a real local save and a way to move that record into an account without losing or duplicating it. Record that decision. Don’t assume the next person wants guest access.

## 2. Get access sorted out early

Find out what device they’re using to build, which phones they want to support and whether they already have a project. Inspect the workspace yourself when you can.

Use [the setup guide](recommendations/setup.md) to identify accounts, tools, permissions, storage space and any sign-ins or approvals that could hold up the first test. Separate what they need now from what can wait. Install the relevant [skills](skills/README.md). Tell them why you’re asking for each service.

> “You want this to follow you to a new phone. I recommend Supabase for sign-in and saved sets. Do you already have a backend you want to keep?”

If they need to act, give one link and one clear next step. Let them sign in privately. Check the result and resume the conversation without asking them to repeat their idea.

## 3. Show the plan and let the user change it

Sketch the main screens side by side at phone size. Use the person’s words for buttons and labels. Explain where they land after each tap. Show what they’ll see with no saved data, while waiting and when a save fails.

Pick one open design decision at a time. Offer a default with a reason. If the user says “you decide,” use that default and show it in the first preview.

| Decision | A question to ask in context | Where to look |
| --- | --- | --- |
| Navigation | “You’ll switch between Today and History a lot. I’d keep those in the bottom bar. Should Add open a quick form from either tab?” | [Nav bars and Back](recommendations/design.md#the-nav-bar-test) |
| Icons and type | “Do you have a screenshot of an app you like? Which part do you want to borrow?” | [Icon packs, sizing and labels](recommendations/design.md#icons-text-and-touch) |
| Sheets | “You’re only entering weight and reps. Would you like a short sheet so you can still see the previous set?” | [Bottom sheets](recommendations/sheets.md) |
| Keyboard | “Should Done save the set or move to the next field?” | [Keyboard movement](recommendations/sheets.md#one-owner-for-keyboard-movement) |
| Haptics | “I’d give you one light tap after the set saves. Would you prefer just a visual checkmark?” | [Button states and haptics](recommendations/design.md#press-every-button) |
| Loading and animation | “Would it help to see the new set slide into the list, or would you rather it appear immediately?” | [Loading and motion](recommendations/design.md#watch-it-load) |

Show the revised plan after feedback. Keep the first version, later ideas and open decisions separate. Ask “Does that match how you’d use it?” before building the agreed feature. Save the decisions in the user’s project.

## 4. Prove the feature works

Verify [required services](recommendations/setup.md#4-prove-the-connections) before implementing the feature. Use disposable data to [test the backend](recommendations/data.md). Show what passed and which checks depend on the app.

For the workout example, save one set, close the app and open it again. Sign in, check that the set appears once and find it on the other phone. Edit it there. Delete it and check both devices. Try a failed save and retry. Confirm another account can’t read it.

Test the agreed behavior for this person’s app. If something failed, show where it failed, fix it and repeat the same steps.

## 5. Put it on their phone and ask what felt off

Use [Expo Go, a development build or AppDrop](recommendations/preview.md) for the preview that fits. Give the user a single task to try. Let them attempt it before explaining every tap.

> “Try logging your next set. Where did you expect to tap?”

Capture what happened and what they expected. Adjust the plan, make the smallest useful change and let them try it again. Use [Expo Simulators](recommendations/testing.md) for repeatable device checks and [Expo Observe](recommendations/observe.md) for startup, errors and successful actions. Keep hardware checks like haptic strength on the [physical phone checklist](CHECKLIST.md).

[Back to how to start](README.md) · [Agent instructions](AGENTS.md)
