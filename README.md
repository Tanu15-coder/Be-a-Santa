# Be a Santa

A donation portal for India. An NGO posts one priced need, a donor funds it, and a photo proves it arrived.

Built for Winter Hacks with React, TypeScript and AWS Amplify Gen 2 (Cognito, AppSync, DynamoDB, S3, Lambda) in `ap-south-1`.

## Run it

Needs Node.js 20.20 or newer.

```
npm install
npm run dev          # the site, at http://localhost:5173
npx ampx sandbox     # your own copy of the AWS backend; needs AWS credentials
```

What we are building is in [docs/product.md](docs/product.md), and how is in [docs/tech.md](docs/tech.md).

The first version, built with Express and PostgreSQL, is the repository's first commit.
