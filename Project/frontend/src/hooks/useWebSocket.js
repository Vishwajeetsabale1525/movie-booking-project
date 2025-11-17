// src/hooks/useWebSocket.js
import { useEffect, useRef, useState, useCallback } from 'react';

export const useWebSocket = (showId, userSession, onMessage) => {
  const [isConnected, setIsConnected] = useState(false);
  const [readyState, setReadyState] = useState(WebSocket.CONNECTING);
  const [reconnectAttempts, setReconnectAttempts] = useState(0);

  const ws = useRef(null);
  const reconnectTimeout = useRef(null);
  const heartbeatInterval = useRef(null);
  const manualCloseRef = useRef(false);

  const MAX_RECONNECT_ATTEMPTS = 5;
  const RECONNECT_BASE_DELAY = 2000;

  // ✅ Fixed: Memoize URL builder
  const buildUrl = useCallback(() => {
    const sessionParam = encodeURIComponent(
      userSession || `user_${Date.now()}`
    );
    return `ws://localhost:8000/api/seat-selection/ws/show/${showId}?session=${sessionParam}`;
    // return `ws://16.170.168.34:8000/api/seat-selection/ws/show/${showId}?session=${sessionParam}`;
  }, [showId, userSession]);

  const connect = useCallback(() => {
    if (
      ws.current &&
      (ws.current.readyState === WebSocket.OPEN ||
        ws.current.readyState === WebSocket.CONNECTING)
    ) {
      return;
    }

    try {
      const WS_URL = buildUrl();
      console.log('🎯 Connecting to WebSocket:', WS_URL);

      ws.current = new WebSocket(WS_URL);

      ws.current.onopen = () => {
        console.log('🎉 WebSocket connected successfully');
        setIsConnected(true);
        setReadyState(WebSocket.OPEN);
        setReconnectAttempts(0);

        // Start heartbeat
        if (heartbeatInterval.current) clearInterval(heartbeatInterval.current);
        heartbeatInterval.current = setInterval(() => {
          if (ws.current?.readyState === WebSocket.OPEN) {
            try {
              ws.current.send(JSON.stringify({ type: 'heartbeat' })); // ✅ Fixed: type instead of action
            } catch (e) {
              console.warn('Ping failed', e);
            }
          }
        }, 25000);
      };

      ws.current.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          console.log('📨 WebSocket message received:', data);

          if (data.type === 'heartbeat_ack') return;
          if (onMessage) onMessage(data);

        } catch (error) {
          console.error('❌ Error parsing WebSocket message:', error);
        }
      };

      ws.current.onerror = (event) => {
        console.error('💥 WebSocket error:', event);
        setIsConnected(false);
      };

      ws.current.onclose = (event) => {
        console.log('🔌 WebSocket closed:', event.code, event.reason);
        setIsConnected(false);
        setReadyState(WebSocket.CLOSED);

        if (heartbeatInterval.current) {
          clearInterval(heartbeatInterval.current);
          heartbeatInterval.current = null;
        }

        if (manualCloseRef.current) {
          console.log('✋ Manual close, not reconnecting');
          return;
        }

        if (
          event.code !== 1000 &&
          reconnectAttempts < MAX_RECONNECT_ATTEMPTS
        ) {
          const delay = RECONNECT_BASE_DELAY * Math.pow(2, reconnectAttempts);
          console.log(
            `🔄 Reconnecting in ${delay}ms... (Attempt ${
              reconnectAttempts + 1
            }/${MAX_RECONNECT_ATTEMPTS})`
          );

          reconnectTimeout.current = setTimeout(() => {
            setReconnectAttempts((prev) => prev + 1);
            connect();
          }, delay);
        } else if (reconnectAttempts >= MAX_RECONNECT_ATTEMPTS) {
          console.error('❌ Max reconnection attempts reached');
        }
      };

    } catch (error) {
      console.error('❌ WebSocket connection failed:', error);
    }
  }, [buildUrl, onMessage, reconnectAttempts]);

  const sendMessage = useCallback(
    (message) => {
      if (ws.current?.readyState === WebSocket.OPEN) {
        const messageWithMeta = {
          ...message,
          user_session: userSession,
          timestamp: new Date().toISOString(),
        };

        console.log('📤 Sending WebSocket message:', messageWithMeta);
        ws.current.send(JSON.stringify(messageWithMeta));
        return true;
      }
      console.warn('⚠️ WebSocket not connected, cannot send message');
      return false;
    },
    [userSession]
  );

  // ✅ FIXED: Updated to use proper message types
  const lockSeat = useCallback(
    (seatId) => {
      return sendMessage({ type: 'lock_seat', seat_id: seatId }); // ✅ Fixed: type instead of action
    },
    [sendMessage]
  );

  const unlockSeat = useCallback(
    (seatId) => {
      return sendMessage({ type: 'unlock_seat', seat_id: seatId }); // ✅ Fixed: type instead of action
    },
    [sendMessage]
  );

  // ✅ FIXED: Updated reserve function to use proper message type
  const reserveSeatsBackground = useCallback(
    (seatIds) => {
      return sendMessage({ 
        type: 'reserve_seats', // ✅ Fixed: type instead of action
        seat_ids: seatIds
      });
    },
    [sendMessage]
  );

  const disconnect = useCallback(() => {
    manualCloseRef.current = true;

    if (reconnectTimeout.current) {
      clearTimeout(reconnectTimeout.current);
      reconnectTimeout.current = null;
    }
    if (heartbeatInterval.current) {
      clearInterval(heartbeatInterval.current);
      heartbeatInterval.current = null;
    }

    try {
      if (
        ws.current &&
        ws.current.readyState !== WebSocket.CLOSED &&
        ws.current.readyState !== WebSocket.CLOSING
      ) {
        ws.current.close(1000, 'Manual disconnect');
      }
    } catch (e) {
      console.warn('Error while closing websocket', e);
    }
  }, []);

  // Auto-reconnect when connection is lost unexpectedly
  useEffect(() => {
    manualCloseRef.current = false;
    connect();

    return () => {
      disconnect();
    };
  }, [connect, disconnect]);

  // Reset reconnect attempts when successfully connected
  useEffect(() => {
    if (isConnected) {
      setReconnectAttempts(0);
    }
  }, [isConnected]);

  return {
    isConnected,
    readyState,
    reconnectAttempts,
    lockSeat,
    unlockSeat,
    reserveSeatsBackground,
    sendMessage,
    disconnect,
  };
};