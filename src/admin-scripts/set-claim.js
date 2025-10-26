const admin = require("firebase-admin");
const serviceAccount = require("./jupiterfurniturestore-firebase-adminsdk-fbsvc-0a5a6f1a4c.json");

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

// 🔹 Function to assign role
async function setUserRole(uid, role) {
  try {
    const userRecord = await admin.auth().getUser(uid);
    console.log(`🔍 User found: ${userRecord.uid}, email: ${userRecord.email}`);
    await admin.auth().setCustomUserClaims(uid, { role });
    console.log(`✅ Custom claim '${role}' set for UID: ${uid}`);
  } catch (error) {
    console.error("❌ Error setting custom claims:", {
      message: error.message,
      code: error.code,
      uid: uid,
      role: role,
    });
  }
}

// Example UIDs (replace with the ones from Firebase Authentication > Users tab)
const managerUID = "8rmbiC0RKCUba8FwCPNF261iqiq2";
const clerkUID = "KUN7st6lF5RCEVhCLVtsCuYgQK73";
const adminUID = "IVqEqfOiDqdY8pkNPQkycBOW3q42";

// Assign roles
setUserRole(managerUID, "manager");
setUserRole(clerkUID, "clerk");
setUserRole(adminUID, "admin");
