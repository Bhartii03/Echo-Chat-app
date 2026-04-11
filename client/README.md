# Echo | Real-Time Messaging Architecture

![React](https://img.shields.io/badge/react-%2320232a.svg?style=for-the-badge&logo=react&logoColor=%2361DAFB)
![NodeJS](https://img.shields.io/badge/node.js-6DA55F?style=for-the-badge&logo=node.js&logoColor=white)
![Express.js](https://img.shields.io/badge/express.js-%23404d59.svg?style=for-the-badge&logo=express&logoColor=%2361DAFB)
![MongoDB](https://img.shields.io/badge/MongoDB-%234ea94b.svg?style=for-the-badge&logo=mongodb&logoColor=white)
![Socket.io](https://img.shields.io/badge/Socket.io-black?style=for-the-badge&logo=socket.io&badgeColor=010101)

Echo is a highly scalable, real-time chat application built with the MERN stack. It features low-latency bidirectional communication, secure JWT authentication, and seamless cloud-based media sharing.

## 🚀 Key Features

- **Real-Time Communication:** Instant messaging powered by `Socket.io` with dynamic connection management.
- **Cloud Media Integration:** Secure image uploads using `Multer` and `Cloudinary` CDN, ensuring the primary database remains lightweight.
- **Infinite Scroll Pagination:** Optimized MongoDB queries that load messages in chunks (20 at a time) to preserve client memory and reduce server load.
- **Live Status Indicators:** Real-time presence tracking (Online/Offline) and typing indicators.
- **Secure Authentication:** Stateless JWT (JSON Web Token) authentication with encrypted passwords using `bcrypt`.
- **Modular Architecture:** Clean separation of concerns with isolated React components and distinct Express router/controller layers.

## 🛠️ System Architecture

- **Frontend:** React (Vite) for a blazingly fast, single-page application experience.
- **Backend:** Node.js & Express.js handling REST API endpoints and WebSocket upgrades.
- **Database:** MongoDB Atlas (NoSQL) with Mongoose ORM for flexible schema design and relationship mapping.
- **Storage:** Cloudinary CDN for handling multipart form data (images).

## 💻 Running Locally

### Prerequisites

Make sure you have [Node.js](https://nodejs.org/) installed, as well as accounts for [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) and [Cloudinary](https://cloudinary.com/).

### 1. Clone the repository

````bash
git clone [https://github.com/Bhartii03/Echo-Chat-app.git](https://github.com/Bhartii03/Echo-Chat-app.git)
cd echo-chat
````


### 2. Set up the Backend
Navigate to the server directory, install dependencies, and create your environment variables.
````bash
cd server
npm install
````

Create a .env file inside the server directory and add the following:
````bash
MONGO_URI=your_mongodb_atlas_connection_string
JWT_SECRET=your_super_secret_jwt_key
CLOUDINARY_CLOUD_NAME=your_cloudinary_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret
````

Start the backend server:
````bash
npm start
````

### 3. Set up the Frontend
Open a new terminal, navigate to the client directory, and install dependencies.
````bash
cd client
npm install
````

Start the React development server:
````bash
npm run dev
````

##🗺️ Roadmap / Future Enhancements
[ ] **Group Chats:** Upgrading the database schema from 1-to-1 relationships to Many-to-Many.

[ ] **Read Receipts:** Double-tick indicators utilizing Socket.io acknowledgments.

[ ] **Redis Pub/Sub:** Implementing horizontal scaling to allow multiple Node.js instances to share Socket.io state.

