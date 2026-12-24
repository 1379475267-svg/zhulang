# Data from: `aniMotum`, an R package for animal movement data: rapid quality control, behavioural estimation and simulation
---

These data were used by Jonsen et al. (in Applications 3.2 & 3.3) to highlight the capabilities of the aniMotum R package for analysis of animal tracking data


## Description of the Data and file structure

File list:

lipe_gps_ex32.csv
- GPS location data for 4 little penguins recorded at a nominal 15 s sampling frequency from AxyTrek data loggers
- Number of variables: 5
- Variable list:
    - id - the unique identifier of the data logger
    - date - the date and time of the observation as: YYYY-MM-DD HH:MM:SS in the UTC time zone
    - lc - the Argos location quality class (here set to "G" for GPS data, as per requirements of the `aniMotum` R package)
    - lon - the observed longitude
    - lat - the observed latitude

lipe_pc_ex32.csv
- processed prey capture events for 4 little penguins, inferred from 3-D accelerometry recorded by AxyTrek data loggers
- Number of variables: 3
- Variable list:
    - id - the unique identifier of the data logger
    - dive_id - the unique (within id) dive number with which the prey capture event occurred
    - date - the data and time of the prey capture event as: YYYY-MM-DD HH:MM:SS in the UTC time zone

sese_extra.csv
- Argos satellite-derived location data for 4 southern elephant seals, obtained from the CLS Argos Kalman filter algorithm & transmitted by SMRU CTD satellite relay data loggers
- Number of variables: 8
- Variable list:
    - id - the unique identifier of the data logger
    - date - the date and time of the observation as: YYYY-MM-DD HH:MM:SS in the UTC time zone
    - lc - the Argos location quality class (values in the set 3,2,1,0,A,B,Z)
    - lon - the observed longitude
    - lat - the observed latitude
    - smaj - the semi-major axis length (m), a component of the Argos Kalman filter error ellipse used to quantify uncertainty in the observed location
    - smin - the semi-minor axis length (m), a component of the Argos Kalman filter error ellipse used to quantify uncertainty in the observed location
    - eor - the error ellipse orientation angle (degrees from North), a component of the Argos Kalman filter error ellipse used to quantify uncertainty in the observed location

hase_ex33.csv
- Argos satellite-derived location data for 1 juvenile harp seal, obtained from the CLS Argos Kalman filter algorithm & transmitted by SMRU satellite relay data loggers
- Number of variables: 8
- Variable list:
    - id - the unique identifier of the data logger
    - date - the date and time of the observation as: YYYY-MM-DD HH:MM:SS in the UTC time zone
    - lc - the Argos location quality class (values in the set 3,2,1,0,A,B,Z)
    - lon - the observed longitude
    - lat - the observed latitude
    - smaj - the semi-major axis length (m), a component of the Argos Kalman filter error ellipse used to quantify uncertainty in the observed location
    - smin - the semi-minor axis length (m), a component of the Argos Kalman filter error ellipse used to quantify uncertainty in the observed location
    - eor - the error ellipse orientation angle (degrees from North), a component of the Argos Kalman filter error ellipse used to quantify uncertainty in the observed location



## Sharing/access Information

Data were dervied from original sources, for further details see:

lipe .csv files: 
- Phillips, L., Carroll, G., Jonsen, I., et al. Variability in prey field structure drives inter-annual differences in prey encounter by a marine predator, the little penguin. Royal Society Open Science, 9, 220028 (2022)
- Carroll, G., Slip, D., Jonsen, I. & Harcourt, R.  Supervised accelerometry analysis can identify prey capture by penguins at sea. Journal of Experimental Biology, 217, 4295–4302 (2014).

sese .csv file:
- Jonsen, I.D., McMahon, C.R., Patterson, T.A. et al. Movement responses to environment: fast inference of variation among southern elephant seals with a mixed effects model. Ecology, 100, e02566 (2019).

hase .csv file:
- Grecian, W.J., Stenson, G.B., Biuw, M. et al. Environmental drivers of population-level variation in the migratory and diving ontogeny of an arctic top predator. Royal Society Open Science, 9 (2022).  

These data are free to use without restrictions.