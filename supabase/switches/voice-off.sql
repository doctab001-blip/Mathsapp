-- Stops the Cori voice everywhere at once. The apps go on reading with the device's own voice.
update private.voice_limits set month_ms = 0, day_ms = 0;
