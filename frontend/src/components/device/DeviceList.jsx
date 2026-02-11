import Swal from "sweetalert2";
import React, { useState } from "react";
import { Clock, AlertCircle, Edit2, Trash2, History, Circle, Wifi, WifiOff } from "lucide-react";
import { removeDevice } from "../../service/deviceService";
import { toast } from "react-toastify";

const DeviceList = ({
  devices,
  selectedDevice,
  onDeviceClick,
  onEdit,
  onDeleteSuccess,
  onShowHistory,
  onManageGeofence,
}) => {
  const [deletingId, setDeletingId] = useState(null);

  const handleRemove = async (e, device) => {
    e.stopPropagation();
    const result = await Swal.fire({
      title: "Gỡ bỏ thiết bị?",
      text: `Bạn có chắc muốn gỡ "${device.name}"? Thiết bị sẽ quay về kho.`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#d33",
      cancelButtonColor: "#3085d6",
      confirmButtonText: "Vâng, gỡ bỏ!",
      cancelButtonText: "Hủy",
      reverseButtons: true,
      buttonsStyling: true,
    });

    if (!result.isConfirmed) return;

    setDeletingId(device.id);

    try {
      await removeDevice(device.id);
      toast.success("Đã gỡ bỏ thiết bị thành công!");
      await Swal.fire("Đã gỡ!", "Thiết bị đã được gỡ bỏ.", "success");
      onDeleteSuccess(device.id);
    } catch (error) {
      const errorMessage =
        error.response?.data && typeof error.response.data === "string"
          ? error.response.data
          : "Có lỗi xảy ra khi gỡ bỏ thiết bị!";
      toast.error(errorMessage);
    } finally {
      setDeletingId(null);
    }
  };

  const handleEdit = (e, device) => {
    e.stopPropagation();
    onEdit(device);
  };

  // --- HÀM TÍNH TOÁN THỜI GIAN VÀ TRẠNG THÁI ---
  const calculateStatus = (device) => {
    // Ưu tiên dùng lastSeen, nếu không có thì dùng lastUpdate
    const lastTimeStr = device.lastSeen || device.lastUpdate;
    
    // Mặc định là offline nếu không có thời gian
    if (!lastTimeStr) {
        return { isReallyOnline: false, timeAgo: "Chưa có dữ liệu" };
    }

    const lastDate = new Date(lastTimeStr);
    const now = new Date();
    // Tính khoảng cách giây
    const diffSeconds = Math.floor((now - lastDate) / 1000);

    // LOGIC QUAN TRỌNG: Quá 120 giây (2 phút) coi như mất kết nối
    const isTimeout = diffSeconds > 120;
    
    // Thiết bị được coi là Online khi: Status backend báo Online VÀ không bị timeout
    const isBackendOnline = device.status?.toUpperCase() === 'ONLINE';
    const isReallyOnline = isBackendOnline && !isTimeout;

    // Tạo chuỗi hiển thị thời gian
    let timeAgo = "";
    if (diffSeconds < 60) timeAgo = "Vừa xong";
    else if (diffSeconds < 3600) timeAgo = `${Math.floor(diffSeconds / 60)} phút trước`;
    else if (diffSeconds < 86400) timeAgo = `${Math.floor(diffSeconds / 3600)} giờ trước`;
    else timeAgo = `${Math.floor(diffSeconds / 86400)} ngày trước`;

    return { isReallyOnline, timeAgo };
  };

  return (
    <div className="flex-1 overflow-y-auto p-3">
      {devices.length === 0 ? (
        <div className="text-center py-8 text-gray-500">
          <p className="font-medium">Chưa có thiết bị nào</p>
          <p className="text-sm mt-2">Nhấn nút "+" để kích hoạt thiết bị</p>
        </div>
      ) : (
        devices.map((device) => {
          // Tính toán trạng thái cho từng thiết bị
          const { isReallyOnline, timeAgo } = calculateStatus(device);

          return (
            <div
              key={device.id}
              onClick={() => onDeviceClick(device)}
              className={`mb-3 p-4 rounded-xl cursor-pointer transition-all ${
                device.sos
                  ? "bg-red-50 border-2 border-red-500"
                  : selectedDevice?.id === device.id
                  ? "bg-blue-50 border-2 border-blue-500"
                  : "bg-white border-2 border-gray-200 hover:border-blue-400 hover:shadow-md"
              }`}
            >
              {/* Header Card */}
              <div className="flex items-start justify-between mb-2">
                <div className="flex-1">
                  <h3 className="text-base font-bold text-gray-800 mb-1">
                    {device.name}
                  </h3>
                  <span className="text-xs font-mono text-gray-500 bg-gray-100 px-2 py-0.5 rounded">
                    {device.deviceToken}
                  </span>
                </div>
                
                {/* Badge Trạng thái: Dựa trên isReallyOnline đã tính toán */}
                <span
                  className={`px-3 py-1 rounded-full text-xs font-bold border ${
                    isReallyOnline
                      ? "bg-green-100 text-green-700 border-green-200"
                      : "bg-gray-100 text-gray-500 border-gray-200"
                  }`}
                >
                  {isReallyOnline ? "ONLINE" : "OFFLINE"}
                </span>
              </div>

              {/* Dòng hiển thị chi tiết trạng thái */}
              <div className="mb-3 pt-2 border-t border-dashed border-gray-200 mt-2">
                 {isReallyOnline ? (
                    // Nếu Online: Chỉ hiện đang hoạt động
                    <div className="flex items-center gap-2 text-green-600 font-medium text-sm">
                       <Wifi size={16} />
                       <span>Đang hoạt động</span>
                    </div>
                 ) : (
                    // Nếu Offline: Hiện thời gian mất tín hiệu
                    <div className="flex items-center gap-2 text-gray-500 text-sm">
                       <WifiOff size={16} />
                       <span>Mất tín hiệu {timeAgo}</span>
                    </div>
                 )}
              </div>

              {/* Cảnh báo SOS / Geofence */}
              {device.sos && (
                <div className="flex items-center gap-2 px-3 py-2 bg-red-500 text-white rounded-lg text-sm font-semibold mb-3 animate-pulse">
                  <AlertCircle size={16} />
                  <span>CẢNH BÁO SOS!</span>
                </div>
              )}

              {device.geofence === "OUTSIDE" && !device.sos && (
                <div className="flex items-center gap-2 px-3 py-2 bg-orange-500 text-white rounded-lg text-sm font-semibold mb-3">
                  <AlertCircle size={16} />
                  <span>Ngoài vùng an toàn</span>
                </div>
              )}

              {/* Buttons Actions */}
              <div className="flex items-center gap-2 mt-3 pt-3 border-t border-gray-200">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    if (onShowHistory) onShowHistory(device);
                  }}
                  className="flex-1 flex items-center justify-center gap-1.5 px-2 py-2 bg-purple-50 text-purple-600 rounded-lg hover:bg-purple-100 transition-colors text-xs font-bold"
                >
                  <History size={14} />
                  Lịch sử
                </button>

                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    if (onManageGeofence) onManageGeofence(device);
                  }}
                  className="flex-1 flex items-center justify-center gap-1.5 px-2 py-2 bg-green-50 text-green-600 rounded-lg hover:bg-green-100 transition-colors text-xs font-bold"
                >
                  <Circle size={14} />
                  Safe Zone
                </button>

                <button
                  onClick={(e) => handleEdit(e, device)}
                  className="w-10 flex items-center justify-center py-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-colors"
                  title="Sửa tên"
                >
                  <Edit2 size={14} />
                </button>

                <button
                  onClick={(e) => handleRemove(e, device)}
                  disabled={deletingId === device.id}
                  className="w-10 flex items-center justify-center py-2 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition-colors disabled:opacity-50"
                  title="Gỡ thiết bị"
                >
                  {deletingId === device.id ? (
                    <div className="animate-spin h-3 w-3 border-2 border-red-600 border-t-transparent rounded-full"></div>
                  ) : (
                    <Trash2 size={14} />
                  )}
                </button>
              </div>
            </div>
          );
        })
      )}
    </div>
  );
};

export default DeviceList;