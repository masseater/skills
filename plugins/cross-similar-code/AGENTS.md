# cross-similar-code

This plugin runs fallow across all of masseater's repositories to find similar functions—both within a single repository and across repositories—and returns consolidation requests for the missing shared abstractions.

- The SessionStart hook installs fallow and the local embedding model, and requires Node.js and npm.
