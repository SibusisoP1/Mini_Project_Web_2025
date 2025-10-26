import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
} from "firebase/auth";
// Import Firestore functions to create and set document data
import { doc, setDoc } from "firebase/firestore";
// Import Firebase authentication and Firestore instances
import { auth, db } from "./firebase";

// Async function to register a new user with email, password, and additional profile data
export const registerUser = async (
  email,
  password,
  name,
  address,
  contactInfo
) => {
  try {
    // Create a new user with email and password using Firebase Authentication
    const userCredential = await createUserWithEmailAndPassword(
      auth,
      email,
      password
    );
    // Extract the authenticated user object
    const user = userCredential.user;
    // Create or update a document in the 'customers' collection with user details
    await setDoc(doc(db, "customers", user.uid), {
      name, // User's full name
      address, // User's address
      contact_info: contactInfo, // User's contact information (e.g., phone number)
      order_history: [], // Initialize empty array for order history
    });
    // Return success response with user object
    return { success: true, user };
  } catch (error) {
    // Return failure response with error message if registration fails
    return { success: false, error: error.message };
  }
};

// Async function to log in an existing user with email and password
export const loginUser = async (email, password) => {
  try {
    // Sign in the user with email and password using Firebase Authentication
    const userCredential = await signInWithEmailAndPassword(
      auth,
      email,
      password
    );
    // Return success response with user object
    return { success: true, user: userCredential.user };
  } catch (error) {
    // Return failure response with error message if login fails
    return { success: false, error: error.message };
  }
};
