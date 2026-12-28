-- Brings the Cori voice back, with its usual limits: 1 hour 45 minutes in any 30 days, 20 minutes a day.
update private.voice_limits set month_ms = 6300000, day_ms = 1200000;
