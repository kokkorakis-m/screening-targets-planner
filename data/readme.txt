# Data of the Screening Targets Planner

These files hold what the model of the study estimates for breast, cervical, and colorectal cancer screening in 43
European countries under any invitation target and any participation target: the additional deaths averted per year,
split into the delayed gain and the new-screening gain, the added colonoscopies, perforations, and bleeding events, and
breast overdiagnosis.

Gains are per year at full effect, which is reached 23 to 34 years after a change in coverage (13 years for lung cancer
screening), and are not forecasts for any calendar year. Deaths averted now are those of 2023. The means are the
model's means over its 20,000 simulations. The 95% uncertainty intervals that the planner computes for other targets
are approximate, because they come from 2,000 of those simulations. At the study's scenarios the exact intervals are
in `presets.json`.

## How targets work

- Each program has two targets between 0 and 1 in steps of 0.05: invitation coverage (the share of the target
  population invited) and participation (the share of the invited who take part).
- A target of 0 keeps the current value. Otherwise, within each simulation, invitation coverage becomes the larger of
  the target and that simulation's current value, and participation likewise, so a target never lowers a value.
  Current values are drawn around each country's figure in every simulation (figures of 0.995 or more with mean 0.97).
  A target close to or below a country's figure can therefore still avert some deaths, in the simulations whose drawn
  value lies below the target.
- In a country without an organized program, a new program starts when the invitation target is above 0. It invites
  the target share of the population, at a participation equal to the larger of the participation target and the
  reference participation, which is the median participation of programs for the same cancer in the country's
  subregion or, for Eastern Europe, in all 43 countries. The median leaves out Poland's colonoscopy program, programs
  that invite only people who were not screened recently or who are already in contact with primary care, and
  participation that was itself derived from this median or from an assumed invitation coverage.
  `in_reference_median` in `constants.json` marks the programs it uses. The new program replaces opportunistic
  screening, so it adds deaths averted only where its coverage exceeds that of opportunistic screening today, which
  counts at its lower effectiveness. With an invitation target of 0 nothing changes in these countries, which is why
  raising participation alone adds nothing there.
- Every country keeps its current test. Existing and new colorectal programs count as using a fecal immunochemical
  test (FIT), also in Czechia, Germany and Slovakia, whose programs offer colonoscopy as well. The exceptions are
  Albania and Croatia (guaiac fecal occult blood test, gFOBT) and Poland (colonoscopy, one every 10 years per person
  covered). New cervical programs count as using cytology, except in Lithuania, whose screening already starts with a
  test for human papillomavirus (HPV).
- The study's scenarios are nodes of the grid. S1 is the EU invitation target, 90% invited at current participation
  (0.90, 0). S2 is S1 with participation at the European guideline levels, 0.75 for breast, 0.70 for cervical, and 0.65
  for colorectal screening. S2p is participation at these levels with current invitation coverage. S6 is full
  coverage, (1, 1). No scenario is called S5.

## Files

Each JSON file begins with `about`, one sentence on what its values are. In `grid.json` and `constants.json`,
`significant_figures` is the number of significant figures to which the values are rounded (4 for
`aggregates_today`).

### grid.json: means at every pair of targets

Means over all 20,000 simulations, for each program, country and node, rounded to 7 significant figures.

- `nodes`: the 21 target values, 0 to 1 in steps of 0.05.
- `node_index`: how a pair of targets maps to a position. A step is a target in units of 0.05 (0 to 20), and the
  position is 21 times the invitation step plus the participation step. S1 (0.90, 0) is position 378; S2 for breast
  (0.90, 0.75) is 393.
- `countries`: the 43 ISO3 codes in the order used throughout.
- `programs.<program>.<measure>.<ISO3>`: 441 numbers, one per node. The measures are:
  - `new_screening_gain`: deaths averted per year by the added screening.
  - `colonoscopies`, `perforations`, `bleeding`: colorectal screening only, added per year.

Means of countries add up, so a total over countries or programs is the sum of their means.

### constants.json: values that do not depend on the targets

- `programs`: breast, cervical, colorectal.
- `countries`: for each country its `iso3` code, `name`, `eu27` membership, UN `subregion` (Cyprus, which the UN
  places in Western Asia, counts in Southern Europe), `per_100k_full_coverage` (`deaths`, the new-screening gain of the
  three programs together, and `colonoscopies`, those added, both at full coverage and per 100,000 people aged 50 to
  74 in 2023, worked out with the number of people rounded to 3 significant figures; `null` where the study withholds
  the rate), the `aggregates` it belongs to and `rates_suppressed_combined` (true where fewer than 10 deaths a year
  are expected from the three cancers at the ages at which screening mainly averts them; the study withholds the rates
  of these countries and gives their counts).
- `aggregates`: the countries of each reporting unit, in the study's order: EU-27, non-EU countries, Europe (42
  countries), Europe without Russia (41 countries), the four subregions, Ukraine, and the four EU regions, which hold
  the EU member states of each subregion. Ukraine is left out of every total and shown on its own.
- `aggregates_today`: for each of these units and programs, the current `invitation` (the share of all eligible people
  who are invited, 0 in a country without a program) and `participation` (the share of the people invited who take
  part).
- `country_programs.<program>.<ISO3>`:
  - `has_program`: whether the model counts an organized program. Programs without personal invitations count as no
    program.
  - `program_type`: the program according to the sources (national, regional, pilot or none). Some national,
    regional and pilot programs count as no program in the model because no usable figures exist.
  - `test`: mammography; cytology or HPV; FIT, gFOBT or colonoscopy (abbreviations as above).
  - `invitation`, `participation` and `opportunistic_share` (the share of people outside the program screened on
    their own initiative): central current values, for countries with a program.
  - `invitation_status` and `participation_status`: measured (reported by the program or by a trial, or computed from
    reported figures), imputed (split from examination coverage alone, adjusted to match it, capped at 1, assumed, or
    based on figures from outside the program), by design (the `invitation` of France's cervical program, which
    invites only women not screened recently and counts as inviting all women; its `participation`, the share of all
    women screened through it, is marked imputed) or no program. The planner marks imputed values and those by design
    with "est."
  - `in_reference_median`: for countries with a program, whether its `participation` is one of the values of which the
    reference participation is the median. Participation adjusted to match examination coverage can be one of them,
    although it is marked imputed.
  - `survey_coverage` (self-reported screening corrected for reporting error, or examination statistics, which are not
    corrected) and `reference_participation`: central values, for countries without a program.
  - `rates_suppressed`: true where fewer than 10 deaths a year are expected from this cancer at the ages at which
    screening mainly averts them.
  - `delayed_gain`: mean deaths averted per year by screening already delivered as it reaches full effect. It is the
    same under every target.
  - `deaths_averted_now`: mean deaths averted per year by current screening (S0), with its parts
    `deaths_averted_now_organized`, `deaths_averted_now_opportunistic` and, for colorectal screening,
    `deaths_averted_now_colonoscopy` (colonoscopy for any indication).

### presets.json: the study's values at its scenarios

Exact means and 95% uncertainty intervals over the 20,000 simulations.

- `scenarios`: the targets of S1, S2, S2p and full coverage (S6), and a description of S0 (current screening), S3
  (lung cancer screening) and S4 (prostate cancer screening).
- `units`: the 13 aggregates, then the 43 countries.
- `values.<program>.<scenario>.<unit>.<measure>`: `[mean, 2.5th percentile, 97.5th percentile]`. The programs are
  breast, cervical, colorectal, `bcc` (the three combined within each simulation), lung (S3) and prostate (S4). The
  measures are:
  - `averted_now` and its parts `averted_now_organized`, `averted_now_opportunistic` and `averted_now_colonoscopy`
    (S0).
  - `additional`, `delayed` and `new_screening`: additional deaths averted per year and their two parts.
  - `colonoscopies`, `perforations`, `bleeding`: per year, colorectal; for aggregates also
    `colonoscopies_per_death_averted` and `perforations_per_death_averted`.
  - `overdiagnosed_uk_panel` and `overdiagnosed_euroscreen`: breast cancers overdiagnosed per year by the added
    screening, at 3.0 (Independent UK Panel) or 0.5 (EUROSCREEN) per death averted; `overdiagnosed_delayed_uk_panel`
    and `overdiagnosed_delayed_euroscreen` for the delayed gain.
  - `overdiagnosed` (lung, S3) and `overdiagnosed_mri_pathway` and `overdiagnosed_without_mri` (prostate, S4): cancers
    overdiagnosed per year.
  - A value is `null` where it is undefined, such as a ratio per death averted in a unit that gains nothing.

### sims.bin and sims.json: 2,000 simulations for uncertainty intervals

`sims.bin` holds the state of every 10th simulation (2,000 in all, the same simulations for every country and program,
so totals can be summed within simulations). `sims.json` describes it:

- `n_sims`: 2,000; `simulation_indices`: the first of the 20,000 simulations taken (`start`, 0), the `step` (10) and
  the number taken (`count`); `byte_order`: little-endian; `layout`: how the rows of a block follow each other;
  `total_bytes`: the size of `sims.bin`; `countries` and `programs` as above.
- `entries`: the 129 country-programs, breast first, each country in order within a program. Each entry gives its
  `program`, `iso3`, `has_program` and its `row` in the blocks of entries with or without a program.
- `colonoscopy_program`: countries whose colorectal program counts as screening by colonoscopy alone (Poland).
- `blocks`: the arrays in the file, each with its `name`, `dtype`, `rows` (what a row stands for: an entry, an entry
  with or without a program, a country, or a kind of colonoscopy), byte `offset` and `length` (number of values). Row r
  of a block holds one value per simulation, at positions r times 2,000 to r times 2,000 plus 1,999. Effective
  coverage counts screening outside programs at its lower effectiveness. With a program, it is c + `lambda_o` x (1 - c),
  where c is `invitation` x `participation`. Without one, it is `survey_lambda` today and, once a new program starts,
  the larger of `survey_lambda` and the c of that program.
  - `A` (float32, one row per entry): the deaths averted per year that a rise in effective coverage from 0 to 1 would
    bring in that simulation (for colorectal screening, among people without a colonoscopy for any indication). The
    new-screening gain is A times the added effective coverage.
  - `delayed_gain` (float32, one row per entry).
  - `colonoscopy_load` (float32, one row per country): the colonoscopies per year that a rise in effective coverage
    from 0 to 1 would bring in that simulation (a stool test every 2 years, its positive share and the share
    completing colonoscopy, or one colonoscopy every 10 years in a colonoscopy program, among people without a
    colonoscopy in the past 10 years). The added colonoscopies are `colonoscopy_load` times the added effective
    coverage.
  - `perforation_rate` and `bleeding_rate` (float32, two rows): events per colonoscopy after a positive stool test, and
    per primary screening colonoscopy.
  - `invitation`, `participation` and `lambda_o` (uint16, one row per entry with a program): current invitation
    coverage, participation, and opportunistic coverage weighted by the effectiveness of opportunistic screening.
  - `survey_lambda` and `reference_participation` (uint16, one row per entry without a program): current coverage
    (`survey_coverage` as drawn and corrected in each simulation, weighted by the effectiveness of opportunistic
    screening) and the reference participation of a new program.
  - Shares are stored as whole numbers from 0 to 65,535 and read as the stored number divided by 65,535 (the `scale`
    of the block).

The rounding of the stored values moves a simulation's gain by at most 0.0023% of A, and the EU-27 total of a
simulation by about 0.002%. Intervals from 2,000 simulations differ a little from those of all 20,000: the Monte Carlo
error of a 2.5th percentile is about 3% of the interval's half-width.

### model.js: the per-simulation model

A plain ES module without dependencies. `parseSims(sims.json, sims.bin)` reads the file; `simGains(sims, targets)`
returns each simulation's new-screening gain and delayed gain by country and program, and the added colonoscopies,
perforations and bleeding events, with the rules and the arithmetic of the study's model, so its values equal the
model's.
`sumOverCountries`, `addArrays`, `summarize` (mean with 2.5th and 97.5th percentiles, computed as numpy does) and
`summarizePerDeath` build totals and intervals; `nodeIndex` and `gridValue` read `grid.json`.

## How the planner computes its numbers

- The planner's "more deaths averted per year" is the new-screening gain alone (`new_screening_gain` in `grid.json`,
  `new_screening` in `presets.json`). The delayed gain, which no target changes, is given in the sentence below the
  result. The study's main result, the additional deaths averted per year (`additional`), is the sum of the two. For
  lung and prostate cancer screening, the planner shows `additional`.
- Totals over countries or programs: means add, and intervals do not. An interval comes from the totals within each
  simulation, as their 2.5th and 97.5th percentiles.
- At the study's scenarios the planner shows the values of `presets.json`. At other targets it shows the exact mean
  from `grid.json` and an approximate interval from the 2,000 simulations, marked "about."
- Rates per 100,000 people aged 50 to 74: a result times the country's `per_100k_full_coverage`, divided by the same
  result at full coverage (S6 in `presets.json`). A rate is left out where this value is `null`. These are crude rates,
  so they differ from the age-standardized rates of the study.
- Harms per death averted (in `presets.json`, not shown on the page): the study takes, within each simulation with a
  new-screening gain above 0, the ratio of the harm total to that gain, and then the mean and percentiles over those
  simulations (`summarizePerDeath`). This is not the ratio of the two means.
- Breast overdiagnosis: 3.0 (Independent UK Panel) or 0.5 (EUROSCREEN) times the new-screening gain, and the same
  factors times the delayed gain for the delayed part.
- The study prints counts of 1,000 or more to 3 significant figures (14,442 shows as 14,400), counts from 100 as whole
  numbers, from 10 with one decimal and below 10 with two.

## Limits

- Colonoscopies are additional, not total. They follow the added effective coverage, not deaths averted, and Poland's
  colonoscopy program adds about six times as many colonoscopies per person covered as a typical stool-test program.
- Some gains within simulations are below 0. In a few simulations the drawn effect of breast screening is below 0 (a
  net harm), which the model keeps. The delayed gain is also below 0 where effective coverage is drawn higher before a
  program started than it is now, in about 40% of simulations for breast screening in Austria and almost half for
  cervical screening in Malta. Elsewhere it is below 0 in at most 2% of simulations, mostly where a newer test is drawn
  as less effective than the test it replaced.
- Gains under any targets are values per year at full effect. The study's results for the years to 2045, its
  age-standardized rates, and its sensitivity analyses are not in these files.
