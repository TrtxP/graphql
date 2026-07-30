# GraphQL Realtime API

This project is an implementation of a highly efficient GraphQL API for social platforms. It supports user profile management, recommendation queries, and real-time data updates via GraphQL subscriptions.

---

## 🚀 Key Features

* **Realtime Updates**: Full user lifecycle support via Subscriptions (`userCreated`, `userUpdated`, `userDeleted`).
* **Optimized Performance**: Limited data sampling via pagination (`slicing`) in `recommendations` and `connections` queries to prevent API overloading and minimize latency.
* **Nested Data Resolvers**: Efficient handling of nested GraphQL types (`User` -> `Bio` -> `Profile`) via dedicated field resolvers.
* **Environment Security**: Automatic disabling of introspection and Sandbox in production environments (enabled only in `dev` mode).
* **Graceful Shutdown**: Proper termination of active WebSocket connections and HTTP server upon process interruption.

---

## 🛠 Tech Stack

* **Runtime**: Node.js
* **Language**: TypeScript
* **Server**: Apollo Server v5 + Express 
* **Realtime**: `graphql-ws`, `ws`, `graphql-subscriptions`
* **Dev Tools**: `nodemon`, `ts-node`

---

## 📥 Installation & Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Run in development mode:**
   ```bash
   npm run dev
   ```

3. **Run in production mode:**
   ```bash
   npm run start
   ```

---

## 🔍 Testing Examples

### 1. Subscription on User Creation
Subscribe to receive real-time updates whenever a new user is created:

```graphql
subscription UserCreated {
  userCreated {
    id
    username
    bio {
      id
      bio
    }
  }
}
```

### 2. Getting Recommendations
Query an optimized list of recommended users:

```graphql
query GetRecommendations {
  recommendations {
    id
    username
    profile {
      avatarUrl
    }
  }
}
```

### 3. Creating a New User (Mutation)
Executing this mutation will instantly push an event payload to any active `OnUserCreated` subscription listeners:

```graphql
mutation CreateNewUser {
  createUser(username: "ivan_new") {
    id
    username
    bio {
      id
      bio
    }
  }
}
```

> **Note:** All queries can be tested using Apollo Sandbox, Postman (GraphQL over WebSocket), or Insomnia.

### Using Postman for GraphQL Testing

You can also use the Postman app to test the GraphQL schema and inspect responses directly in the UI.

1. Open Postman and create a new request.
2. Set the request type to `POST`.
3. Enter the GraphQL endpoint URL of the running API.
4. In the request body, choose `GraphQL` mode and paste a query, mutation, or subscription.
5. Click **Send** to execute the operation and view the returned JSON response in Postman.

This is useful for validating schema structure, checking field resolvers, and visually inspecting real-time results from mutations and subscriptions.