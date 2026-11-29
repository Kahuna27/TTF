#!/usr/bin/env python3
"""
Script to update all HTML pages with common changes:
- Service area text changes
- Copyright year update
- Logo path fixes
- Image path updates (JPG to WebP)
- Favicon updates
- Form field updates
- Add mobile call button
- Add canonical links and meta descriptions
"""

import re
import sys

# Common replacements
def update_service_area_text(content):
    """Replace Brisbane mentions with Sunshine Coast and hinterland"""
    patterns = [
        (r"Brisbane's north", "Sunshine Coast and hinterland"),
        (r"Brisbane north", "Sunshine Coast and hinterland"),
        (r"Brisbane's North", "Sunshine Coast and hinterland"),
        (r"Sunshine Coast and Surrounding Areas", "Sunshine Coast and hinterland"),
        (r"Sunshine Coast and surrounding areas", "Sunshine Coast and hinterland"),
        (r"Servicing the Sunshine Coast Region", "Servicing the Sunshine Coast and hinterland"),
        (r"Based on the Sunshine Coast \| Servicing the Sunshine Coast Region", "Servicing the Sunshine Coast and hinterland"),
    ]
    for old, new in patterns:
        content = re.sub(old, new, content)
    return content

def update_copyright(content):
    """Update copyright year to 2026"""
    return re.sub(r"&copy; 2025", "&copy; 2026", content)

def update_logo_paths(content):
    """Fix logo path inconsistencies"""
    # Fix relative paths to absolute
    content = re.sub(r'src="images/[Ll]ogocb2\.png"', 'src="/images/logocb2.png"', content)
    content = re.sub(r'src="images/logo\.png"', 'src="/images/logocb2.png"', content)
    return content

def update_image_paths_to_webp(content):
    """Convert image references from JPG to WebP"""
    # Update img src
    for img in ['A1', 'A2', 'C1', 'C2', 'C3', 'CR1', 'HR1', 'T1', 'T2', 'T3']:
        content = re.sub(rf'(src=["\']/?images/{img})\.jpg', rf'\1.webp', content)
    
    # Update CSS background images
    content = re.sub(r'url\([\'"]?/?images/([A-Z0-9]+)\.jpg[\'"]?\)', r"url('/images/\1.webp')", content)
    
    return content

def update_favicon(content):
    """Update favicon link"""
    content = re.sub(
        r'<link rel="icon" type="image/png" href="/images/favicon\.png">',
        '<link rel="icon" href="/favicon.ico">',
        content
    )
    return content

def add_mobile_call_button_css(content):
    """Add mobile call button CSS if not present"""
    if 'mobile-call-button' in content:
        return content
    
    css_to_add = '''
        /* Mobile Call Button */
        .mobile-call-button {
            display: none;
            position: fixed;
            bottom: 20px;
            right: 20px;
            padding: 1rem 1.5rem;
            background: var(--accent-green);
            color: var(--light);
            text-decoration: none;
            border-radius: 50px;
            font-weight: 600;
            font-size: 1rem;
            box-shadow: 0 4px 15px rgba(76, 175, 80, 0.4);
            z-index: 999;
            transition: all 0.3s ease;
        }

        .mobile-call-button:hover {
            background: #45a049;
            transform: translateY(-2px);
            box-shadow: 0 6px 20px rgba(76, 175, 80, 0.5);
        }

        .mobile-call-button i {
            margin-right: 0.5rem;
        }

        @media (max-width: 768px) {
            .mobile-call-button {
                display: inline-block;
            }
        }'''
    
    content = content.replace('</style>', css_to_add + '\n    </style>')
    return content

def add_mobile_call_button_html(content):
    """Add mobile call button HTML if not present"""
    if '<a href="tel:0402346481" class="mobile-call-button">' in content:
        return content
    
    html_to_add = '\n    <!-- Mobile Call Button -->\n    <a href="tel:0402346481" class="mobile-call-button"><i class="fas fa-phone"></i> Call</a>\n'
    
    # Add after mobile drawer
    content = re.sub(
        r'(</div>\s*</div>\s*<!-- Mobile Drawer Menu -->)',
        r'\1' + html_to_add,
        content
    )
    
    # Also try another pattern
    if '<a href="tel:0402346481" class="mobile-call-button">' not in content:
        content = re.sub(
            r'(<a href="#contact" class="drawer-cta">Get Quote</a>\s*</div>)',
            r'\1' + html_to_add,
            content
        )
    
    return content

def update_form_select_css(content):
    """Update form CSS to include select styling"""
    if '.form-group select' in content:
        return content
    
    # Update input/textarea styling to include select
    content = re.sub(
        r'(\.form-group input,)\s*(\.form-group textarea \{)',
        r'\1\n        .form-group select,\n        \2',
        content
    )
    
    content = re.sub(
        r'(\.form-group input:focus,)\s*(\.form-group textarea:focus \{)',
        r'\1\n        .form-group select:focus,\n        \2',
        content
    )
    
    return content

if __name__ == '__main__':
    if len(sys.argv) < 2:
        print("Usage: python update-pages.py <html-file>")
        sys.exit(1)
    
    filepath = sys.argv[1]
    
    with open(filepath, 'r', encoding='utf-8') as f:
        content = f.read()
    
    # Apply all updates
    content = update_service_area_text(content)
    content = update_copyright(content)
    content = update_logo_paths(content)
    content = update_image_paths_to_webp(content)
    content = update_favicon(content)
    content = add_mobile_call_button_css(content)
    content = add_mobile_call_button_html(content)
    content = update_form_select_css(content)
    
    with open(filepath, 'w', encoding='utf-8') as f:
        f.write(content)
    
    print(f"Updated {filepath}")
