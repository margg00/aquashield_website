---
id: cable-vs-flow
slug: leak-cable-or-flow-sensing-in-data-centers
title: Leak cable or flow sensing: which one protects a liquid-cooled data center?
description: A leak cable confirms liquid on the floor. Flow sensing per rack branch sees the loop. The two methods side by side for liquid-cooled data centers.
metaTitle: Leak cable or flow sensing in a liquid-cooled data center
metaDescription: A leak cable confirms liquid on the floor. Flow sensing per rack branch sees the cooling loop. Both methods compared side by side.
date: 2026-12-09
updated: 2026-12-09
order: 3
author: Tim Baumeister
authorId: tim-baumeister
segment: data-centers
segmentLabel: Data centers
coverAlt: Two parallel lines running diagonally through the dark, a cable on a tiled floor with a dull orange point at a small puddle and a pipe above it with a bright blue ring.
answer: A leak cable and flow sensing protect a liquid-cooled data center at two different moments of the same leak. The leak cable confirms liquid on the floor. Clamp-on flow sensing on the branch to each rack sees the deviation in the loop and names the rack. A team that wants time to act needs the view of the loop.
statValue: 25+ buildings
statLabel: live with AquaShield in Europe and the US.
statSource: AquaShield sites
statDate: 2026
definition: Flow sensing per rack branch means one clamp-on flow sensor on the pipe that feeds each rack. The readings of all branches are compared with each other and with the learned normal of the loop.
faq1q: Does flow sensing replace leak cables in a data center?
faq1a: No. The two answer different questions. The cable confirms that liquid is on the floor, whatever its source. Flow sensing sees the deviation in the cooling loop and names the rack.
faq2q: Can flow sensors be installed on a running cooling loop?
faq2a: Yes. The sensors clamp onto the outside of the branch to each rack in two minutes each. Nothing is cut into the loop, and the loop keeps running.
faq3q: What does a leak cable not tell you?
faq3a: Where the liquid left the loop and how long the leak has been running. The cable reports the place where liquid reached it on the floor.
---
## One leak, two moments

A leak in a liquid cooling loop has two moments. First, liquid leaves the loop at a joint on a rack branch. Later, it has run down the rack and reached the floor.

A leak cable works at the second moment and flow sensing at the first. Why the floor is late is covered in [how to detect a leak in a liquid-cooled data center](/blog/liquid-cooling-leak-detection-in-data-centers/). This post puts the two methods side by side.

## Leak cable and flow sensing side by side

| Question | Leak cable | Flow sensing per rack branch |
| --- | --- | --- |
| What does it sense? | Liquid that touches the cable on the floor or under the raised floor | The flow on the branch to each rack and on supply and return |
| When does it report? | After liquid has left the loop and reached the cable | When the flow on one branch stops matching its neighbors |
| What does it tell you? | That liquid is on the floor in this room or zone | Which rack and which branch deviate |
| How is it installed? | Laid along the floor, under the racks or under the raised floor | Clamped onto the outside of each branch in two minutes per sensor, while the loop keeps running |
| What does it leave open? | Where the liquid left the loop and how long the leak has been running | Liquid that does not come from the loop, such as water from a pipe above the room |

## The question each method answers

### Leak cable: is there liquid on the floor?

A leak cable gives a clear answer. When it fires, liquid is on the floor. It does so for liquid from any source, which is why it belongs under a raised floor and in a plant room.

Its limit is the order of events. The cable reports after the liquid has left the loop, and by then the rack has already lost cooling. It also names the place where the liquid landed, and the leaking joint can sit at another rack.

### Flow sensing: which branch has stopped running normally?

Clamp-on sensors on the branch to each rack read the flow around the clock. Hydraulic models detect leaks and other anomalies in the live flow data, and the system adapts to how the loop runs under load.

A weeping joint shows up as flow on one branch that no longer matches its neighbors. The alert names the rack and the branch, so the team can act before the rack loses cooling.

The limit of flow sensing is the loop itself. Liquid from any other source never shows in the loop's flow.

## One leak seen by both methods

A made-up example shows the order. A joint on the branch to rack 7 starts to weep during a night shift.

1. Liquid leaves the loop at the joint. The flow on branch 7 stops matching its neighbors.
2. Flow sensing flags the deviation. The alert names rack 7 and its branch.
3. The team goes to rack 7 and decides what to do with the branch while the rack is still cooled.
4. If nobody acts, the liquid runs down the rack and reaches the floor. The cable fires and confirms it.

With both methods in place, the cable is the second message about this leak. With the cable alone, it is the first message, and the search for the rack starts at that point.

## What to install where

The two methods answer different questions, and a liquid-cooled facility needs both answers.

- **Keep the leak cable** where liquid from any source has to be confirmed: under raised floors, in plant rooms and along the main pipe runs.
- **Add flow sensing** on every rack branch and on supply and return, where the cost of a leak is the outage.
- **Leave the loop's own controller as it is.** It watches temperatures and pump state. Flow per branch is a third signal next to those two.

The flow sensors clamp onto the outside of the pipe. Nothing is cut into the loop, and nothing touches the coolant. [How non-invasive leak detection works](/blog/how-does-non-invasive-leak-detection-work/) explains the installation.

## What the alert has to contain

A cable alarm and a flow alert lead to different first steps. After a cable alarm, the team looks for the source. After a flow alert, the team already has the rack and the branch and goes there.

The test for leak detection in a data hall is whether the alert names a place the team can walk to. The [guide to water leak detection for buildings](/blog/water-leak-detection-for-buildings/) puts the same question to six methods, and [what to do when a leak alert arrives](/blog/what-to-do-when-a-leak-alert-arrives/) covers the steps after an alert in a building.

## Where flow sensing runs today

The sensors and models are the ones that watch residential risers today, in 25+ buildings in Europe and the US. First data center sites in Switzerland.

See the [data centers page](/data-centers/), or [book a 30-minute call](/book-a-call/?for=data-centers).
