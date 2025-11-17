import { useEffect } from "react";
import { authService } from "../services/authService";

const PendingApproval = () => {

  useEffect(() => {
  const interval = setInterval(async () => {
    const freshUser = await authService.me();
    if (freshUser.is_approved === "True") {
      window.location.reload();
    }
  }, 30000);

  return () => clearInterval(interval);
}, []);
  
    
  return (
    <div style={{ textAlign: "center", marginTop: "80px" }}>
      <h2>Your theater admin account is under review ✅</h2>
      <p>Please wait for superadmin approval. We'll notify you by email.</p>
    </div>
  );
};

export default PendingApproval;
