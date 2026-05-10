# Agent OS API

REST API for dashboard card management (Torre de Control).

## Setup

```bash
npm install
cp .env.example .env
# Update .env with your Supabase credentials
npm run dev
```

## Endpoints

### Create Card
```bash
curl -X POST http://localhost:3000/api/cards \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Sample Card",
    "description": "A test card",
    "type": "code",
    "context": {"objective": "Test"},
    "details_by_type": {"repo": "NexAI/test"}
  }'
```

### List Cards
```bash
curl http://localhost:3000/api/cards?status=ready&limit=10
```

### Get Ready Cards (ORBIT polling)
```bash
curl http://localhost:3000/api/cards/ready
```

### Get Single Card
```bash
curl http://localhost:3000/api/cards/{id}
```

### Update Card Status
```bash
curl -X PATCH http://localhost:3000/api/cards/{id} \
  -H "Content-Type: application/json" \
  -d '{"status": "in_progress", "actual_cost": 25.50}'
```

### Delete Card
```bash
curl -X DELETE http://localhost:3000/api/cards/{id}
```

## Testing

```bash
npm test
```

## Deployment to Vercel

1. Push to GitHub
2. Connect repo in Vercel dashboard
3. Set environment variables: `SUPABASE_URL`, `SUPABASE_KEY`
4. Deploy
