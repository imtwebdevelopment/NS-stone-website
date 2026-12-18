import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { checkPincodeApi } from '../services/api';
import { useAuth } from './AuthContext';

const LocationContext = createContext();

const getUserLocationKey = user => {
  const userId = user?._id || user?.id;
  return userId ? `ns_stone_user_location_${userId}` : null;
};

export const LocationProvider = ({ children }) => {
  const { user, isAuthenticated, loading: authLoading, updateProfile } = useAuth();
  const prevAuthRef = useRef(isAuthenticated);
  const hasAutoPromptedRef = useRef(false);

  const [location, setLocation] = useState(() => {
    try {
      const saved = localStorage.getItem('ns_stone_guest_location');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && parsed.pincode) return parsed;
      }
    } catch (e) {}
    return null;
  });

  const [isLocationModalOpen, setIsLocationModalOpen] = useState(false);

  // Sync location when auth state or user's default address changes
  useEffect(() => {
    if (authLoading) return;

    let active = true;

    if (isAuthenticated && user) {
      // Clear any guest location so it never leaks into authenticated session
      localStorage.removeItem('ns_stone_guest_location');

      const defaultAddr = user.addresses?.find(a => a.isDefault) || user.addresses?.[0];
      if (defaultAddr?.pincode) {
        checkPincodeApi(defaultAddr.pincode)
          .then(data => {
            if (!active) return;
            setLocation({
              pincode: defaultAddr.pincode,
              city: data.city || defaultAddr.city || '',
              state: data.state || defaultAddr.state || '',
              serviceable: Boolean(data.serviceable),
              estimatedDelivery: data.estimatedDelivery || '',
              deliveryMessage: data.deliveryMessage || data.message || '',
              deliveryCharge: data.deliveryCharge ?? null,
              baseDeliveryCharge: data.baseDeliveryCharge ?? null,
              freeDeliveryMinOrder: data.freeDeliveryMinOrder ?? null
            });
          })
          .catch(() => {
            if (!active) return;
            setLocation({
              pincode: defaultAddr.pincode,
              city: defaultAddr.city || '',
              state: defaultAddr.state || '',
              serviceable: true,
              estimatedDelivery: 'Standard Delivery',
              deliveryMessage: ''
            });
          });
      } else {
        let savedUserLoc = null;
        try {
          const userKey = getUserLocationKey(user);
          const raw = userKey ? localStorage.getItem(userKey) : null;
          if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed && parsed.pincode) savedUserLoc = parsed;
          }
        } catch (e) {}
        setLocation(savedUserLoc);
        if (!savedUserLoc && !hasAutoPromptedRef.current) {
          hasAutoPromptedRef.current = true;
          setIsLocationModalOpen(true);
        }
      }
    } else if (prevAuthRef.current && !isAuthenticated) {
      // User just logged out: clear authenticated location and prompt to set location
      localStorage.removeItem('ns_stone_guest_location');
      localStorage.removeItem('ns_stone_location');
      setLocation(null);
      hasAutoPromptedRef.current = true;
      setIsLocationModalOpen(true);
    } else if (!isAuthenticated && !location?.pincode && !hasAutoPromptedRef.current) {
      // First visit as guest with no saved location: automatically open location modal
      hasAutoPromptedRef.current = true;
      setIsLocationModalOpen(true);
    }

    prevAuthRef.current = isAuthenticated;
    return () => {
      active = false;
    };
  }, [authLoading, isAuthenticated, user]);

  // Persist guest location only when not authenticated
  useEffect(() => {
    if (!isAuthenticated) {
      try {
        if (location?.pincode) {
          localStorage.setItem('ns_stone_guest_location', JSON.stringify(location));
        } else {
          localStorage.removeItem('ns_stone_guest_location');
        }
      } catch (e) {}
    }
  }, [location, isAuthenticated]);

  const checkAndSetPincode = async pincode => {
    const cleanPin = String(pincode || '').trim();
    if (!/^[1-9][0-9]{5}$/.test(cleanPin)) {
      return {
        serviceable: false,
        pincode: cleanPin,
        message: 'Please enter a valid 6-digit Indian pincode.'
      };
    }

    const data = await checkPincodeApi(cleanPin);
    const nextLocation = data.serviceable
      ? {
          pincode: data.pincode,
          city: data.city,
          state: data.state,
          serviceable: true,
          estimatedDelivery: data.estimatedDelivery,
          deliveryMessage: data.deliveryMessage || '',
          deliveryCharge: data.deliveryCharge ?? null,
          baseDeliveryCharge: data.baseDeliveryCharge ?? null,
          freeDeliveryMinOrder: data.freeDeliveryMinOrder ?? null
        }
      : {
          pincode: cleanPin,
          city: data.city || '',
          state: data.state || '',
          serviceable: false,
          estimatedDelivery: '',
          deliveryMessage: data.message || 'Currently unavailable at your location.'
        };

    // If logged in and serviceable, update the customer's default saved address in MongoDB
    if (isAuthenticated && user && data.serviceable) {
      const existingAddresses = Array.isArray(user.addresses) ? user.addresses : [];
      if (existingAddresses.length > 0) {
        const defaultIdx = existingAddresses.findIndex(a => a.isDefault);
        const targetIdx = defaultIdx !== -1 ? defaultIdx : 0;
        const updatedAddresses = existingAddresses.map((addr, idx) =>
          idx === targetIdx
            ? {
                ...addr,
                pincode: data.pincode,
                city: data.city || addr.city,
                state: data.state || addr.state,
                isDefault: true
              }
            : { ...addr, isDefault: false }
        );
        await updateProfile({ addresses: updatedAddresses });
      }
    }

    if (isAuthenticated && user) {
      try {
        const userKey = getUserLocationKey(user);
        if (userKey) {
          localStorage.setItem(userKey, JSON.stringify(nextLocation));
        }
      } catch (e) {}
    }

    setLocation(nextLocation);
    return nextLocation;
  };

  return (
    <LocationContext.Provider
      value={{
        location,
        setLocation,
        checkAndSetPincode,
        isLocationModalOpen,
        setIsLocationModalOpen
      }}
    >
      {children}
    </LocationContext.Provider>
  );
};

export const useLocationContext = () => useContext(LocationContext);
