# GraphQl Realtime API

This project is an implementation of high-efficient GraphQL API for social platforms that supports working with user profiles,
recommendations and data updating via real-time subscriptions.

---

## 🚀 Key Features

* **Realtime Updates**: Full user lifesycle support via Subscriptions (`userCreated`,`userUpdated`, `userDeleted`).
* **Optimized Performance**: Using limited data sampling via pagination (`slicing`) in `recommendations` and `connections` queries for avoiding of API overloading and minimizing of lags.
* **Nested Data Resolvers**: Efficient handling of nested types (`User` -> `Bio` -> `Profile`) via separated resolver fields.
* **Environment Security**: Automatic disabling introspection and SandBox in prodaction environment (available only in `dev` mode).
* **Graceful Shutdown**: Correct termination of WebSocket connections and HTTP server when stopping the process.

---

## 🛠 Technological Stack

* **Runtime**: Node.js
* **Language**: TypeScript
* **Server**: Apollo v5 + Express 
* **Realtime**: `graphql-ws`, `ws`, `graphql-subscriptions`
* **Dev Tools**: `nodemon`, `ts-node`

---

## 📥 Installing and launching

1. **Install dependencies:**
   ```
   npm i
   ```
2. **Launching in development mode:**
   ```
   npm run dev
   ```
3. **Lanching in production mode:**
   ```
   npm run start
   ```

---

## 🔍 Testing Examples

1. **Subscription on creating:**
    
   Write this query in Apollo SandBox for receiving real-time updates of creating new users:

   ```grapgql
   subscription OnUserCreated {
     userCreated {
       id
       username
       bioId {
         bio
       }
     }
   }
   ```

2. **Getting recommmendations:**
   
   The query return an optimized list of first 50 users except first current:

   ```graphql
   query GetRecommendations {
     recommendations {
       id
       username
       profileId {
         avatarUrl
       }
     }
   }
   ```

3. **Creating new user via mutation:**
    
   Calling this mutation is already displayed in tab with subcriptions:

   ```graphql
   mutation CreateNewUser {
     createUser(username: "ivan_new") {
       id
       username
     }
   }
   ```

**All queries should be tested yourselves according to query examples from TS of graphql task.**

---