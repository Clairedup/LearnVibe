@echo off
REM ffmpeg wrapper that forwards args to a docker ffmpeg image. Requires Docker installed and running.
REM Usage: ffmpeg-wrapper.bat [ffmpeg args]
setlocal
REM Mount current working directory into /work in container and forward args
nset ARGS=%*
ndocker run --rm -v "%CD%:/work" -w /work jrottenberg/ffmpeg:4.4-ubuntu ffmpeg %ARGS%
endlocal
