function getOBUdata() {
  const data = [
    {
      // ต้องตรงกับ CAR_IDENTIFIER และ NEXT_PUBLIC_CAR_IDENTIFIER
      id: '65ac9720191a85b6842de0ec',
      // ต้องตรงกับ OBU/.env -> OBU_SOCKET_PORT
      port: 8002,            // ✅ ใช้เป็น number
      name: 'car01',         // ปรับชื่อได้ตามชอบ
    },
  ];
  return data;
}

module.exports = {
  getOBUdata,
};
