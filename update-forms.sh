#!/bin/bash

# This script updates forms on all pages to use the new structure

# Define pages and their subjects
declare -A pages=(
    ["colorbond-fencing/index.html"]="Colorbond Fencing Inquiry"
    ["timber-fencing/index.html"]="Timber Fencing Inquiry"
    ["aluminium-fencing/index.html"]="Aluminium Fencing Inquiry"
    ["retaining-walls/index.html"]="Retaining Walls Inquiry"
    ["laser-cut-screens/index.html"]="Laser Cut Screens Inquiry"
)

for page in "${!pages[@]}"; do
    subject="${pages[$page]}"
    echo "Updating form in $page with subject: $subject"
    
    # Use Python to update the form
    python3 << PYTHON
import re

with open("$page", "r") as f:
    content = f.read()

# Read the template
with open("form-template.html", "r") as f:
    form_template = f.read()

# Replace the placeholder with the actual subject
form_html = form_template.replace("SUBJECT_PLACEHOLDER", "$subject")

# Find and replace the existing form
# Match from <form to </form>
pattern = r'<form class="contact-form".*?</form>'
content = re.sub(pattern, form_html, content, flags=re.DOTALL)

with open("$page", "w") as f:
    f.write(content)

print(f"Updated $page")
PYTHON
done
