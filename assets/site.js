
{ s.replace("        'spawn',\n        'discord'\n", "        'spawn'\n")
   .replace(/        discord: \[\n            'Community Updates',\n            'Discord Announcement Feed',\n            'The Discord announcement feed will be connected after the Discord integration is configured\.'\n        \]\n\n/, "")
   .replace("['status', 'players', 'map', 'spawn', 'discord'].includes(PAGE)", "['status', 'players', 'map', 'spawn'].includes(PAGE") }
