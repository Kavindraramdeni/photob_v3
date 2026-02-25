#!/bin/bash

# PhotoBooth v3 - Project Verification Script
# This script checks that all files are present and valid

echo "================================================"
echo "PhotoBooth v3 - Project Verification"
echo "================================================"
echo ""

# Color codes
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Counters
PASS=0
FAIL=0

# Function to check file exists
check_file() {
    if [ -f "$1" ]; then
        echo -e "${GREEN}✓${NC} $1 exists"
        ((PASS++))
        return 0
    else
        echo -e "${RED}✗${NC} $1 missing"
        ((FAIL++))
        return 1
    fi
}

# Function to check directory exists
check_dir() {
    if [ -d "$1" ]; then
        echo -e "${GREEN}✓${NC} $1/ directory exists"
        ((PASS++))
        return 0
    else
        echo -e "${RED}✗${NC} $1/ directory missing"
        ((FAIL++))
        return 1
    fi
}

# Function to validate JSON
check_json() {
    if python3 -m json.tool "$1" > /dev/null 2>&1; then
        echo -e "${GREEN}✓${NC} $1 is valid JSON"
        ((PASS++))
        return 0
    else
        echo -e "${RED}✗${NC} $1 has invalid JSON"
        ((FAIL++))
        return 1
    fi
}

# Function to check JavaScript syntax
check_js() {
    if node -c "$1" 2>/dev/null; then
        echo -e "${GREEN}✓${NC} $1 syntax is valid"
        ((PASS++))
        return 0
    else
        echo -e "${RED}✗${NC} $1 has syntax errors"
        ((FAIL++))
        return 1
    fi
}

echo "Checking directory structure..."
echo "---------------------------------------"
check_dir "api"
check_dir "public"
check_dir "public/css"
check_dir "public/js"
check_dir "public/images"

echo ""
echo "Checking configuration files..."
echo "---------------------------------------"
check_file "package.json"
check_file "vercel.json"
check_file ".gitignore"
check_file ".env.example"
check_file "README.md"
check_file "SETUP_GUIDE.md"

echo ""
echo "Checking source files..."
echo "---------------------------------------"
check_file "public/index.html"
check_file "public/css/styles.css"
check_file "public/js/app.js"
check_file "api/transform.js"

echo ""
echo "Validating JSON files..."
echo "---------------------------------------"
check_json "package.json"
check_json "vercel.json"

echo ""
echo "Validating JavaScript files..."
echo "---------------------------------------"
check_js "public/js/app.js"
check_js "api/transform.js"

echo ""
echo "Checking HTML structure..."
echo "---------------------------------------"
if grep -q "<!DOCTYPE html>" public/index.html; then
    echo -e "${GREEN}✓${NC} HTML doctype present"
    ((PASS++))
else
    echo -e "${RED}✗${NC} HTML doctype missing"
    ((FAIL++))
fi

if grep -q "<title>" public/index.html; then
    echo -e "${GREEN}✓${NC} HTML title present"
    ((PASS++))
else
    echo -e "${RED}✗${NC} HTML title missing"
    ((FAIL++))
fi

echo ""
echo "Checking CSS..."
echo "---------------------------------------"
if [ -s "public/css/styles.css" ]; then
    echo -e "${GREEN}✓${NC} CSS file has content"
    ((PASS++))
else
    echo -e "${RED}✗${NC} CSS file is empty"
    ((FAIL++))
fi

echo ""
echo "Checking API endpoint..."
echo "---------------------------------------"
if grep -q "export default async function handler" api/transform.js; then
    echo -e "${GREEN}✓${NC} API handler function present"
    ((PASS++))
else
    echo -e "${RED}✗${NC} API handler function missing"
    ((FAIL++))
fi

if grep -q "ANTHROPIC_API_KEY" api/transform.js; then
    echo -e "${GREEN}✓${NC} API key reference present"
    ((PASS++))
else
    echo -e "${RED}✗${NC} API key reference missing"
    ((FAIL++))
fi

echo ""
echo "Checking JavaScript functionality..."
echo "---------------------------------------"
if grep -q "class PhotoBooth" public/js/app.js; then
    echo -e "${GREEN}✓${NC} PhotoBooth class present"
    ((PASS++))
else
    echo -e "${RED}✗${NC} PhotoBooth class missing"
    ((FAIL++))
fi

if grep -q "getUserMedia" public/js/app.js; then
    echo -e "${GREEN}✓${NC} Camera API implementation present"
    ((PASS++))
else
    echo -e "${RED}✗${NC} Camera API implementation missing"
    ((FAIL++))
fi

echo ""
echo "Checking vercel configuration..."
echo "---------------------------------------"
if grep -q "\"version\": 2" vercel.json; then
    echo -e "${GREEN}✓${NC} Vercel version 2 configured"
    ((PASS++))
else
    echo -e "${RED}✗${NC} Vercel version missing"
    ((FAIL++))
fi

if grep -q "\"@vercel/node\"" vercel.json; then
    echo -e "${GREEN}✓${NC} Node.js runtime configured"
    ((PASS++))
else
    echo -e "${RED}✗${NC} Node.js runtime not configured"
    ((FAIL++))
fi

echo ""
echo "================================================"
echo "Verification Summary"
echo "================================================"
echo -e "Total checks: $((PASS + FAIL))"
echo -e "${GREEN}Passed: $PASS${NC}"
echo -e "${RED}Failed: $FAIL${NC}"
echo ""

if [ $FAIL -eq 0 ]; then
    echo -e "${GREEN}✓ All checks passed! Project is ready for deployment.${NC}"
    echo ""
    echo "Next steps:"
    echo "1. Run 'npm install' to install dependencies"
    echo "2. Copy .env.example to .env and add your API key"
    echo "3. Run 'vercel dev' to test locally"
    echo "4. Run 'vercel --prod' to deploy"
    exit 0
else
    echo -e "${RED}✗ Some checks failed. Please fix the issues above.${NC}"
    exit 1
fi
