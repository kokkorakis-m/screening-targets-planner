# Screening Targets Planner

The Screening Targets Planner shows, for 43 European countries, how many more breast, cervical, and colorectal cancer deaths would be averted per year, and how many more colonoscopies would be required, if more people were invited to screening or more of those invited took part. Version 1.0, built December 22, 2026, is at https://kokkorakis-m.github.io/screening-targets-planner/.

The planner is a static site. `index.html` reads the JSON files and `data/sims.bin` by relative path and does its calculations in the browser, with no external script, stylesheet or font, and no cookies. To run it locally, serve this folder with any static web server, for example `python3 -m http.server 8000`, and open http://localhost:8000.

Every view has its own address, kept in query parameters:

| Parameter | Meaning |
|---|---|
| `place` | A country by its three-letter code (`POL`), an EU region (`eu-north`, `eu-west`, `eu-south`, `eu-east`), or `europe` for all 42 countries without Ukraine; the EU-27 when absent |
| `inv` | People invited, in percent of all eligible people: 50 to 100 in steps of 5, or `now` for today's values; 90 when absent |
| `pb`, `pc`, `pcr` | People taking part, in percent of those invited, in breast, cervical, and colorectal screening: 30 to 100 in steps of 5; today's values when absent |
| `map=colonoscopies` | Colors the map by colonoscopies instead of deaths averted |
| `view=methods` | Methods, definitions, data, and citation |

For example, `?place=POL&inv=90&pb=75&pc=70&pcr=65` opens Poland at the EU target and the European guideline levels.

## Files

- `data/presets.json`: the results of the study at its scenarios, with 95% uncertainty intervals.
- `data/grid.json`: averages at every pair of targets, by country and cancer.
- `data/constants.json`: countries and groups of countries, today's screening, and values that do not depend on the targets.
- `data/sims.bin` and `data/sims.json`: 2,000 simulations, from which the page works out approximate intervals for other targets.
- `data/model.js`: the arithmetic of the page as a module.
- `data/readme.txt`: every key of these files, and how the page computes its numbers.

## Definitions

- More deaths averted per year: the cancer deaths that the chosen targets would avert per year, beyond those that today's screening averts now and later. They are counted at full effect, 23 years after a change in screening for breast, 25 for colorectal, and 34 for cervical cancer, in the population of 2023, and are not a forecast for a calendar year.
- More colonoscopies per year: colonoscopies on top of today's, after a positive stool test or, in Poland, as the screening test itself. All belong to colorectal screening.
- Eligible people: women aged 50 to 69 years for breast, women aged 30 to 65 for cervical, and women and men aged 50 to 74 for colorectal screening.
- EU target: inviting 90% of eligible people by 2025.
- European guideline levels: participation among those invited of 75% for breast, 70% for cervical, and 65% for colorectal screening.
- Lung and prostate screening: results of the study for one choice of ages, invitation, and participation each. The targets do not change them, and the totals leave them out.
- 95% interval: the middle 95% of the model's simulations.

## Sources

- Global Burden of Disease Study 2023, deaths and population. Source: Institute for Health Metrics and Evaluation. Used with permission. All rights reserved. https://vizhub.healthdata.org/gbd-results/
- EU Country Cancer Profiles 2025, by the Organisation for Economic Co-operation and Development and the European Commission. https://www.oecd.org/en/about/projects/eu-country-cancer-profiles-2025.html
- Eurostat, program data on cancer screening. https://doi.org/10.2908/HLTH_PS_PREV
- European Health Interview Survey 2019, self-reported screening (Eurostat data sets hlth_ehis_pa5e, hlth_ehis_pa6e, hlth_ehis_pa7e, and hlth_ehis_pa8e). Breast https://ec.europa.eu/eurostat/databrowser/view/hlth_ehis_pa7e/default/table, cervical https://ec.europa.eu/eurostat/databrowser/view/hlth_ehis_pa8e/default/table, stool test https://ec.europa.eu/eurostat/databrowser/view/hlth_ehis_pa5e/default/table, colonoscopy https://ec.europa.eu/eurostat/databrowser/view/hlth_ehis_pa6e/default/table
- CanScreen5, the screening database of the International Agency for Research on Cancer. https://doi.org/10.1038/s41591-023-02315-6
- National program reports and surveys, which the paper will list by country.
- Europe's Beating Cancer Plan, the EU target. https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:52021DC0044
- European quality assurance guidelines, the guideline levels: breast https://publications.iarc.who.int/Non-Series-Publications/Other-Non-Series-Publications/European-Guidelines-For-Quality-Assurance-In-Breast-Cancer-Screening-And-Diagnosis-4th-Edition-2006, colorectal https://doi.org/10.1055/s-0032-1309788, cervical https://doi.org/10.1016/j.pvr.2015.06.006
- Effects of screening among people screened: mammography https://doi.org/10.1016/S0140-6736(12)61611-0, cytology https://doi.org/10.1016/j.ejca.2019.12.013 and https://doi.org/10.1038/bjc.2016.290, testing for human papillomavirus https://doi.org/10.1016/S0140-6736(13)62218-7, colonoscopy https://doi.org/10.1056/NEJMoa2208375. The effect of the fecal immunochemical test and that of screening outside programs are assumptions.
- Overdiagnosed breast cancers per death averted: EUROSCREEN Working Group https://doi.org/10.1258/jms.2012.012077, Independent UK Panel on Breast Cancer Screening https://doi.org/10.1016/S0140-6736(12)61611-0

## Citation

Screening Targets Planner, version 1.0. Built December 22, 2026. https://kokkorakis-m.github.io/screening-targets-planner/. Accessed [date].

The planner accompanies a modeling study of cancer screening in 43 European countries. The manuscript is in preparation. The estimates derive from the Global Burden of Disease Study 2023 and may be used for non-commercial purposes only.
