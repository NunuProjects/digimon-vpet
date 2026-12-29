# Virtual-pet research notes

These notes summarize publicly documented care rules from classic handheld pets. They are written for this browser game and are not a reproduction of any official guide.

## Sources

- [Wikimon: Digital Monster Ver. 1](https://wikimon.net/Digital_Monster_Ver._1)
- [Wikimon: Digital Monster](https://wikimon.net/Digital_Monster)
- [With the Will / File Island: Digimon Virtual Pet](https://lcd.withthewill.net/VpetIntro)
- [With the Will / File Island: V-Pet Version 1](https://lcd.withthewill.net/VpetEvo1)
- [Humulos: Digital Monster evolution guide](https://humulos.com/digimon/dm/)
- [Humulos: Digital Monster Color manual](https://humulos.com/digimon/dmc/manual/)
- [Humulos: Digital Monster Color evolution guide](https://humulos.com/digimon/dmc/)
- [Humulos: Pendulum original manual](https://humulos.com/digimon/pen/manual/)
- [Humulos: Pendulum Color manual](https://humulos.com/digimon/penc/manual/)
- [Humulos: Digital Monster X manual](https://humulos.com/digimon/dmx/manual/)
- [Humulos: Digimon Original Ver.20th manual](https://humulos.com/digimon/dm20/manual/)
- [Tamagotchi P1 care guide](http://thaao.net/tama/p1/?p=guide)
- [Bandai Tamagotchi instruction sheet](https://www.bandai.com/amfile/file/download/file/167/product/1276865)

## How classic Digimon V-pets work

The 1997 Digital Monster is a care loop built around two four-heart meters. Hunger hearts empty over time and are filled with meat. Strength hearts empty over time and are filled by training or protein. Both foods add weight. Training and battles take weight off. If either meter hits zero, a call light comes on. On the original device the player has about twenty minutes to answer before the call expires and a care mistake is recorded. Empty hunger and empty strength at the same moment usually count as one mistake, not two.

A care mistake is specifically an unanswered call. Leaving poop on screen, getting injured, overfeeding, or waking a sleeper are tracked separately. Poop appears on a timer. Several piles can sit there without an immediate penalty, but about eight uncleared messes make the pet sick. Battles can injure a pet even after a win. Medicine treats sickness or injury, sometimes across more than one dose. Leaving an ailment untreated for hours, stacking too many illnesses, or neglecting empty hearts for a long stretch can kill the pet.

Sleep follows a clock. Each form has a bedtime. When it falls asleep the lights should be turned off, or the leftover light becomes a care mistake. Opening food, training, or battle while it sleeps counts as a sleep disturbance. Disturbances are not care mistakes, but some adult evolutions look at them. A full night of sleep restores battle stamina.

Evolution is a checklist, not a single “good care” score. Baby forms mostly wait on a timer. Child forms split on care mistakes. Adult forms look at mistakes, training count, overfeeds, and sleep disturbances. The top forms look at battle count and win ratio. Counters other than battles usually reset when the pet evolves. If no adult recipe matches, the original device falls back to a weak leftover form rather than the prize form.

Pendulum devices add attributes, power, and effort. Vaccine, Data, and Virus work like rock-paper-scissors. Power and full strength hearts change hit chance. Effort rises with training and helps battles, then resets on evolution. Later Color and X devices add freeze or cold mode, which pauses aging and care, plus clearer death rules such as too many injuries or an ailment left for six hours.

## Tamagotchi comparison

The 1996 Tamagotchi also uses four hunger hearts and four happiness hearts. A meal fills hunger. A snack or game fills happiness. When either meter empties, or when the pet falls asleep with the lights on, an attention icon appears. The original window is about fifteen minutes. Each missed call is a care mistake, shortens lifespan, and can change the next form.

Tamagotchi adds discipline. Sometimes the pet calls while already full and happy, or refuses food or play. The correct response is to scold it. A correct scold fills part of the discipline meter. Missing a discipline call is not always a care mistake on the original toy, but low discipline leads to worse adult forms. Lights work like the Digimon devices: turn them off at bedtime, and they come back on at wake-up.

## Current game versus those rules

The current browser game already has hunger hearts, mess, sickness, injury, calls, care mistakes, training, battles, weight, and death from neglect. Several classic pieces are missing or simplified:

- There is no strength-heart meter, and no separate meat versus protein.
- Feed is a single meal. Overfeeding is immediate rather than “stuff until it refuses.”
- Rest starts a short nap. There is no bedtime, light switch, or sleep-disturbance counter.
- Calls currently fire for mess, sickness, tiredness, and loneliness. Classic Digimon calls are hunger, strength, and lights.
- Care mistakes, training, and overfeeds do not reset on evolution.
- Battles use hit points and a flat damage roll. Attributes, power, and win ratio are not central.
- Injury is guaranteed on a loss and absent on a win. Medicine is a single cure.
- Poor care still reaches the same single later form, only later.
- There is no freeze or pause.
- Pacing is a fast browser default, with a hidden speed query for testing.

## What this game should take from that research

The most valuable changes are the ones a player can feel in a short browser session: strength hearts, meat and protein, lights at bedtime, classic call types, stage-reset counters, branching evolutions that use only species already in the animation set, attribute-aware battles, injury chance, freeze, and a visible choice between fast and more authentic pacing.

Some authentic details stay out. This asset set has no Baby II forms and no leftover fallback species such as Numemon, so those branches cannot be copied. Real-time twenty-minute calls and multi-day stage timers are too slow as the default for a browser tab, so they belong in an optional classic pace. Connection battles, Jogress, and traited eggs need hardware or extra characters this repo does not have.
