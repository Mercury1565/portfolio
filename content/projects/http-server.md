---
title: HTTP server in C
summary: >-
  An HTTP server written from scratch in C on raw POSIX sockets, with a step-by-step write-up
  of every stage of the handshake with the operating system, from socket() and bind() to
  listen() and accept().
tech:
  - C
  - POSIX sockets
  - Networking
repo: https://github.com/Mercury1565/http-server
year: "2026"
featured: true
order: 5
---

A from-first-principles look at what a web server actually does. The README doubles as a guide
to sockets, address structures, network byte order, and the request/response loop.
