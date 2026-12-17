
import { useEffect, useState } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from './firebase';

export function useAccountRole() {
  const [role, setRole] = useState('customer');
  const [loadingRole, setLoadingRole] = useState(true);

  useEffect(() => {
    const loadRole = async () => {
      try {
        const user = auth.currentUser;

        if (!user) {
          setRole('customer');
          return;
        }

        const snapshot = await getDoc(doc(db, 'users', user.uid));
        const data = snapshot.exists() ? snapshot.data() : {};

        setRole(
          data.role === 'dealer' && data.dealerStatus === 'approved'
            ? 'dealer'
            : 'customer'
        );
      } catch (error) {
        console.log('Role loading error:', error);
        setRole('customer');
      } finally {
        setLoadingRole(false);
      }
    };

    loadRole();
  }, []);

  return { role, loadingRole };
}
