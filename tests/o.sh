#!/bin/bash
cd /tmp/work/t; timeout 200 node look.js "$1" 2>&1 | grep -v ERR_FAILED | tail -14
