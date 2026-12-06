.PHONY: check

check:
	node scripts/check-static-links.js
	node scripts/check-html-structure.js
	node scripts/check-site-quality.js
	node scripts/test-external-link-check.js
	node scripts/check-secrets.js
