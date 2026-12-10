---
id: liquid-cooling
slug: liquid-cooling-leak-detection-in-data-centers
title: How do you detect a leak in a liquid-cooled data center before the outage?
description: Floor leak cables fire after the water is on the floor. Clamp-on flow sensing per rack sees the deviation in the loop itself.
metaTitle: How to detect a leak in a liquid-cooled data center
metaDescription: Floor leak cables fire after the water is on the floor. Clamp-on flow sensing per rack sees the deviation in the cooling loop itself.
date: 2026-12-04
updated: 2026-12-09
order: 3
author: Paul Beckers
authorId: paul-beckers
segment: data-centers
segmentLabel: Data centers
coverAlt: A row of server racks in perspective with a glowing coolant line feeding each rack.
answer: By watching the cooling loop itself instead of the floor under it. Clamp-on flow sensors watch the branch to each rack, and the system flags a deviation in the loop itself, before enough liquid has escaped to reach a leak cable.
statValue: 25+ buildings
statLabel: live with AquaShield in Europe and the US.
statSource: AquaShield sites
statDate: 2026
definition: A leak cable is a sensing rope laid on the floor that closes a circuit when liquid touches it. It detects liquid that has already left the loop and reached the floor.
faq1q: Do the sensors touch the coolant?
faq1a: No. They clamp onto the outside of the loop's pipes. Nothing is cut into the cooling loop.
faq2q: Does it work with the loop's own monitoring?
faq2a: Yes. The loop's controller watches temperatures and pump state. AquaShield watches flow per branch, which is a different signal.
faq3q: Where is this running?
faq3a: The sensors and the model watch residential risers today, in Europe and the US. First data-center sites in Switzerland.
---
## The problem with the floor

Liquid cooling moves water or coolant through a loop to every rack. The standard way to catch a leak is [a cable on the floor that reacts to moisture](/blog/water-leak-detection-for-buildings/). It works, in the sense that it fires. But it fires after the liquid has left the loop, run down the rack and reached the floor. By then a rack has lost cooling and an outage clock is running.

For a facility lead, the outage hurts more than the water.

## Watching the loop instead

The same physics that finds a weeping joint on a residential riser finds a weeping joint on a cooling branch. Clamp-on sensors watch the flow on every branch and on supply and return. Each one reports around the clock. Nothing is cut into the loop and nothing touches the coolant.

Our hydraulic models detect leaks and other anomalies in the live flow data. The system adapts to how the loop runs under load.

## Per rack, not per room

A leak cable tells you that the room has a leak. Per-branch sensing tells you which rack. [A digital twin of the loop](/blog/what-is-a-digital-twin-of-a-buildings-plumbing/) localizes the deviation to the branch. When branch 3 leaks, the alert names rack 3.

## From residential risers to liquid cooling

The sensors and the model are the ones that watch residential risers today, in 25+ buildings in Europe and the US. The topology is different in a data center, the method is the same. First sites in Switzerland.

## What a first site looks like

A first site is small on purpose.

1. **One loop, one rack row.** Enough branches to show per-rack localization, small enough to install in a day.
2. **Clamp on.** Flow sensors on each branch and on supply and return. No cutting, no coolant contact, no change to the loop's own controller.
3. **Learn.** The system adapts to the loop under the loads the row actually sees, which takes the first weeks.
4. **Detect.** The facility team sees the first alerts on its own racks, with the branch named, and decides from there.

The physics works on residential risers today. The question a first site answers is what the alerts are worth to this facility, and that is answered on its own racks.

The two methods are set side by side in [leak cable or flow sensing](/blog/leak-cable-or-flow-sensing-in-data-centers/).

See the [data centers page](/data-centers/), or [book a 30-minute call](/book-a-call/?for=data-centers).
