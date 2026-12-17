#!/bin/bash

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
MAGENTA='\033[0;35m'
NC='\033[0m' # No Color

echo -e "${BLUE}🚀 Testing All Subscription Endpoints${NC}\n"

# Login and get token
echo -e "${YELLOW}1. Logging in as e4@gmail.com...${NC}"
TOKEN=$(curl -X POST http://localhost:5001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"e4@gmail.com","password":"test1234"}' \
  -s | grep -o '"token":"[^"]*"' | cut -d'"' -f4)

if [ -z "$TOKEN" ]; then
  echo -e "${RED}❌ Login failed${NC}"
  exit 1
fi
echo -e "${GREEN}✅ Login successful${NC}\n"

# Test subscription list
echo -e "${YELLOW}2. Testing GET /api/subscriptions/list${NC}"
RESPONSE=$(curl -H "Authorization: Bearer $TOKEN" \
  http://localhost:5001/api/subscriptions/list -s)
SUCCESS=$(echo $RESPONSE | jq -r '.success')
COUNT=$(echo $RESPONSE | jq -r '.subscriptions | length')
if [ "$SUCCESS" = "true" ]; then
  echo -e "${GREEN}✅ Found $COUNT subscription(s)${NC}"
  echo -e "${MAGENTA}   - Active: $(echo $RESPONSE | jq -r '.stats.active')${NC}"
  echo -e "${MAGENTA}   - Monthly Revenue: \$$(echo $RESPONSE | jq -r '.summary.monthlyRevenue')${NC}"
else
  echo -e "${RED}❌ Failed to get subscriptions${NC}"
fi
echo ""

# Test subscription summary
echo -e "${YELLOW}3. Testing GET /api/subscriptions/summary${NC}"
RESPONSE=$(curl -H "Authorization: Bearer $TOKEN" \
  http://localhost:5001/api/subscriptions/summary -s)
SUCCESS=$(echo $RESPONSE | jq -r '.success')
if [ "$SUCCESS" = "true" ]; then
  echo -e "${GREEN}✅ Got subscription summary${NC}"
  echo -e "${MAGENTA}   - Total: $(echo $RESPONSE | jq -r '.summary.total')${NC}"
  echo -e "${MAGENTA}   - Active: $(echo $RESPONSE | jq -r '.summary.active')${NC}"
  echo -e "${MAGENTA}   - Monthly Spend: \$$(echo $RESPONSE | jq -r '.summary.monthlySpend')${NC}"
  echo -e "${MAGENTA}   - Yearly Spend: \$$(echo $RESPONSE | jq -r '.summary.yearlySpend')${NC}"
else
  echo -e "${RED}❌ Failed to get subscription summary${NC}"
fi
echo ""

# Test available products
echo -e "${YELLOW}4. Testing GET /api/subscriptions/products${NC}"
RESPONSE=$(curl -H "Authorization: Bearer $TOKEN" \
  http://localhost:5001/api/subscriptions/products -s)
SUCCESS=$(echo $RESPONSE | jq -r '.success')
PRODUCT_COUNT=$(echo $RESPONSE | jq -r '.products | length')
if [ "$SUCCESS" = "true" ]; then
  echo -e "${GREEN}✅ Found $PRODUCT_COUNT available product(s)${NC}"
  if [ "$PRODUCT_COUNT" -gt 0 ]; then
    FIRST_PRODUCT_ID=$(echo $RESPONSE | jq -r '.products[0]._id')
    FIRST_PRODUCT_NAME=$(echo $RESPONSE | jq -r '.products[0].name')
    echo -e "${MAGENTA}   - First product: $FIRST_PRODUCT_NAME${NC}"
  fi
else
  echo -e "${RED}❌ Failed to get products${NC}"
fi
echo ""

# Test product plans
if [ ! -z "$FIRST_PRODUCT_ID" ]; then
  echo -e "${YELLOW}5. Testing GET /api/subscriptions/products/:id/plans${NC}"
  RESPONSE=$(curl -H "Authorization: Bearer $TOKEN" \
    "http://localhost:5001/api/subscriptions/products/$FIRST_PRODUCT_ID/plans" -s)
  SUCCESS=$(echo $RESPONSE | jq -r '.success')
  PLAN_COUNT=$(echo $RESPONSE | jq -r '.plans | length')
  if [ "$SUCCESS" = "true" ]; then
    echo -e "${GREEN}✅ Found $PLAN_COUNT plan(s) for $FIRST_PRODUCT_NAME${NC}"
    for i in $(seq 0 $((PLAN_COUNT - 1))); do
      PLAN_NAME=$(echo $RESPONSE | jq -r ".plans[$i].name")
      PLAN_PRICE=$(echo $RESPONSE | jq -r ".plans[$i].pricing.amount")
      PLAN_CYCLE=$(echo $RESPONSE | jq -r ".plans[$i].pricing.billingCycle")
      echo -e "${MAGENTA}   - $PLAN_NAME: \$$PLAN_PRICE/$PLAN_CYCLE${NC}"
    done
  else
    echo -e "${RED}❌ Failed to get product plans${NC}"
  fi
else
  echo -e "${YELLOW}5. Skipping product plans test (no products found)${NC}"
fi
echo ""

# Test getting a specific subscription
echo -e "${YELLOW}6. Testing GET /api/subscriptions/:id (if subscription exists)${NC}"
SUBSCRIPTION_ID=$(curl -H "Authorization: Bearer $TOKEN" \
  http://localhost:5001/api/subscriptions/list -s | jq -r '.subscriptions[0]._id')
if [ ! -z "$SUBSCRIPTION_ID" ] && [ "$SUBSCRIPTION_ID" != "null" ]; then
  RESPONSE=$(curl -H "Authorization: Bearer $TOKEN" \
    "http://localhost:5001/api/subscriptions/$SUBSCRIPTION_ID" -s)
  SUCCESS=$(echo $RESPONSE | jq -r '.success')
  if [ "$SUCCESS" = "true" ]; then
    SUB_STATUS=$(echo $RESPONSE | jq -r '.subscription.status')
    echo -e "${GREEN}✅ Got subscription details (status: $SUB_STATUS)${NC}"
  else
    echo -e "${RED}❌ Failed to get subscription details${NC}"
  fi
else
  echo -e "${MAGENTA}   No subscriptions found to test${NC}"
fi
echo ""

echo -e "${GREEN}✨ All subscription endpoint tests complete!${NC}\n"
