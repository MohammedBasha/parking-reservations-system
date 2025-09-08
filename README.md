# Parking Reservation System

This guide will help you set up and run both the backend and frontend components of the Parking Reservation System.

## Prerequisites

-   [Node.js](https://nodejs.org/) (v14 or later)
-   [npm](https://www.npmjs.com/) (comes with Node.js)
-   A modern web browser (Chrome, Firefox, Edge, etc.)

## Starting the Backend Server

The backend server is built with Express.js and provides the API and WebSocket functionality for the application.

1. Open a terminal/command prompt and navigate to the project root directory:

    ```
    cd path/to/parking-reservations-system
    ```

2. Install the backend dependencies:

    ```
    npm install
    ```

3. Start the backend server:

    ```
    npm start
    ```

    You should see a message like:

    ```
    Parking backend starter listening on http://localhost:3000/api/v1
    ```

    The backend server is now running on port 3000.

## Starting the Frontend Application

The frontend application is built with Next.js and provides the user interface for the application.

1. Open a new terminal/command prompt window (keep the backend server running) and navigate to the frontend directory:

    ```
    cd path/to/parking-reservations-system/frontend
    ```

2. Install the frontend dependencies:

    ```
    npm install
    ```

3. Start the frontend development server:

    ```
    npm run dev
    ```

    You should see a message indicating that the development server is running, typically on port 3000 or 3001.

## Accessing the Application

1. Open your web browser and navigate to:

    ```
    http://localhost:3000
    ```

    (or the port indicated in the frontend startup message)

2. You should see the home page of the Parking Reservation System with options to access different gates, the checkpoint, and the admin dashboard.

## Testing Different Roles

### As a Visitor

-   Click on any gate (e.g., "Main Entrance")
-   Stay on the "Visitor" tab
-   Select an available zone
-   Click "Go" to check in
-   You'll see a ticket that can be printed

### As a Subscriber

-   Click on any gate
-   Switch to the "Subscriber" tab
-   Enter a subscription ID (e.g., `sub_001`)
-   Click "Verify"
-   Select an available zone for that subscription category
-   Click "Go" to check in

### As an Employee (Checkpoint)

-   Click on "Checkpoint" from the home page
-   Login with employee credentials:
    -   Username: `emp1`
    -   Password: `pass1`
-   Enter a ticket ID (e.g., `t_025` for a visitor ticket or `t_010` for a subscriber ticket)
-   View the breakdown and total amount

### As an Admin

-   Click on "Admin Dashboard" from the home page
-   Login with admin credentials:
    -   Username: `admin`
    -   Password: `adminpass`
-   Navigate between the different tabs to manage the parking system

## Verifying Real-time Updates

To verify that real-time updates are working:

1. Open two browser windows
2. Navigate to the same gate in both windows
3. Perform a check-in in one window
4. Observe the zone availability update in real-time in the other window

## Troubleshooting

-   If you encounter a "Connection refused" error, make sure the backend server is running.
-   If the frontend can't connect to the backend, check that the backend is running on port 3000.
-   If you see WebSocket connection errors, verify that the backend server is running and accessible.

## Shutting Down

To stop the servers:

1. Press `Ctrl+C` in each terminal window where a server is running.
