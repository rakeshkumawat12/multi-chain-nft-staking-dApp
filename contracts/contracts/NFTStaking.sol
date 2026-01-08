// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC721/IERC721.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC721/IERC721Receiver.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/Pausable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";


contract NFTStaking is IERC721Receiver, Ownable, Pausable, ReentrancyGuard {
    IERC721 public immutable nftCollection;

    IERC20 public immutable rewardToken;

    uint256 public constant REWARD_RATE = 1e16;

    struct StakeInfo {
        address owner;          
        uint256 stakedAt;       
        uint256 lastClaimTime;  
    }

    mapping(uint256 => StakeInfo) public stakes;

    mapping(address => uint256[]) private userStakedTokens;

    mapping(uint256 => uint256) private tokenIndex;

    uint256 public totalStaked;

    event Staked(address indexed user, uint256 indexed tokenId, uint256 timestamp);

    event Unstaked(address indexed user, uint256 indexed tokenId, uint256 timestamp);

    event RewardsClaimed(address indexed user, uint256 amount, uint256 timestamp);

    event EmergencyUnstake(address indexed user, uint256 indexed tokenId);

    error NotTokenOwner();
    error TokenNotStaked();
    error TokenAlreadyStaked();
    error NoRewardsToClaim();
    error TransferFailed();
    error InvalidTokenId();
    error NoStakedTokens();


    constructor(
        address _nftCollection,
        address _rewardToken,
        address initialOwner
    ) Ownable(initialOwner) {
        require(_nftCollection != address(0), "Invalid NFT address");
        require(_rewardToken != address(0), "Invalid reward token address");

        nftCollection = IERC721(_nftCollection);
        rewardToken = IERC20(_rewardToken);
    }

    function stake(uint256 tokenId) external whenNotPaused nonReentrant {
        if (nftCollection.ownerOf(tokenId) != msg.sender) revert NotTokenOwner();
        if (stakes[tokenId].owner != address(0)) revert TokenAlreadyStaked();

        // Transfer NFT to this contract
        nftCollection.safeTransferFrom(msg.sender, address(this), tokenId);

        // Record stake information
        stakes[tokenId] = StakeInfo({
            owner: msg.sender,
            stakedAt: block.timestamp,
            lastClaimTime: block.timestamp
        });

        // Add to user's staked tokens
        tokenIndex[tokenId] = userStakedTokens[msg.sender].length;
        userStakedTokens[msg.sender].push(tokenId);

        totalStaked++;

        emit Staked(msg.sender, tokenId, block.timestamp);
    }

    function stakeBatch(uint256[] calldata tokenIds) external whenNotPaused nonReentrant {
        for (uint256 i = 0; i < tokenIds.length; i++) {
            uint256 tokenId = tokenIds[i];

            if (nftCollection.ownerOf(tokenId) != msg.sender) revert NotTokenOwner();
            if (stakes[tokenId].owner != address(0)) revert TokenAlreadyStaked();

            nftCollection.safeTransferFrom(msg.sender, address(this), tokenId);

            stakes[tokenId] = StakeInfo({
                owner: msg.sender,
                stakedAt: block.timestamp,
                lastClaimTime: block.timestamp
            });

            tokenIndex[tokenId] = userStakedTokens[msg.sender].length;
            userStakedTokens[msg.sender].push(tokenId);

            totalStaked++;

            emit Staked(msg.sender, tokenId, block.timestamp);
        }
    }

    function unstake(uint256 tokenId) external nonReentrant {
        StakeInfo memory stakeInfo = stakes[tokenId];

        if (stakeInfo.owner != msg.sender) revert NotTokenOwner();

        uint256 rewards = _calculateRewards(tokenId);
        if (rewards > 0) {
            if (!rewardToken.transfer(msg.sender, rewards)) revert TransferFailed();
            emit RewardsClaimed(msg.sender, rewards, block.timestamp);
        }

        delete stakes[tokenId];

        _removeFromUserStakedTokens(msg.sender, tokenId);

        totalStaked--;

        nftCollection.safeTransferFrom(address(this), msg.sender, tokenId);

        emit Unstaked(msg.sender, tokenId, block.timestamp);
    }

    function unstakeBatch(uint256[] calldata tokenIds) external nonReentrant {
        uint256 totalRewards = 0;

        for (uint256 i = 0; i < tokenIds.length; i++) {
            uint256 tokenId = tokenIds[i];
            StakeInfo memory stakeInfo = stakes[tokenId];

            if (stakeInfo.owner != msg.sender) revert NotTokenOwner();

            uint256 rewards = _calculateRewards(tokenId);
            totalRewards += rewards;

            delete stakes[tokenId];
            _removeFromUserStakedTokens(msg.sender, tokenId);
            totalStaked--;

            nftCollection.safeTransferFrom(address(this), msg.sender, tokenId);

            emit Unstaked(msg.sender, tokenId, block.timestamp);
        }

        if (totalRewards > 0) {
            if (!rewardToken.transfer(msg.sender, totalRewards)) revert TransferFailed();
            emit RewardsClaimed(msg.sender, totalRewards, block.timestamp);
        }
    }

    function claimRewards() external nonReentrant {
        uint256[] memory stakedTokens = userStakedTokens[msg.sender];
        if (stakedTokens.length == 0) revert NoStakedTokens();

        uint256 totalRewards = 0;

        for (uint256 i = 0; i < stakedTokens.length; i++) {
            uint256 tokenId = stakedTokens[i];
            uint256 rewards = _calculateRewards(tokenId);

            if (rewards > 0) {
                stakes[tokenId].lastClaimTime = block.timestamp;
                totalRewards += rewards;
            }
        }

        if (totalRewards == 0) revert NoRewardsToClaim();

        if (!rewardToken.transfer(msg.sender, totalRewards)) revert TransferFailed();

        emit RewardsClaimed(msg.sender, totalRewards, block.timestamp);
    }


    function getPendingRewards(address user) external view returns (uint256) {
        uint256[] memory stakedTokens = userStakedTokens[user];
        uint256 totalRewards = 0;

        for (uint256 i = 0; i < stakedTokens.length; i++) {
            totalRewards += _calculateRewards(stakedTokens[i]);
        }

        return totalRewards;
    }

    function getPendingRewardsForToken(uint256 tokenId) external view returns (uint256) {
        return _calculateRewards(tokenId);
    }

    function getStakedTokens(address user) external view returns (uint256[] memory) {
        return userStakedTokens[user];
    }

    function getStakingInfo(address user)
        external
        view
        returns (
            uint256[] memory tokenIds,
            uint256[] memory stakedAt,
            uint256[] memory pendingRewards
        )
    {
        tokenIds = userStakedTokens[user];
        uint256 length = tokenIds.length;

        stakedAt = new uint256[](length);
        pendingRewards = new uint256[](length);

        for (uint256 i = 0; i < length; i++) {
            StakeInfo memory info = stakes[tokenIds[i]];
            stakedAt[i] = info.stakedAt;
            pendingRewards[i] = _calculateRewards(tokenIds[i]);
        }

        return (tokenIds, stakedAt, pendingRewards);
    }

    function emergencyUnstake(uint256 tokenId) external whenPaused nonReentrant {
        StakeInfo memory stakeInfo = stakes[tokenId];

        if (stakeInfo.owner != msg.sender) revert NotTokenOwner();

        delete stakes[tokenId];
        _removeFromUserStakedTokens(msg.sender, tokenId);
        totalStaked--;

        nftCollection.safeTransferFrom(address(this), msg.sender, tokenId);

        emit EmergencyUnstake(msg.sender, tokenId);
    }

    function pause() external onlyOwner {
        _pause();
    }

    function unpause() external onlyOwner {
        _unpause();
    }

    function emergencyWithdrawRewards(uint256 amount) external onlyOwner {
        if (!rewardToken.transfer(owner(), amount)) revert TransferFailed();
    }

    function _calculateRewards(uint256 tokenId) private view returns (uint256) {
        StakeInfo memory stakeInfo = stakes[tokenId];

        if (stakeInfo.owner == address(0)) return 0;

        uint256 timeStaked = block.timestamp - stakeInfo.lastClaimTime;
        return timeStaked * REWARD_RATE;
    }

    function _removeFromUserStakedTokens(address user, uint256 tokenId) private {
        uint256[] storage tokens = userStakedTokens[user];
        uint256 index = tokenIndex[tokenId];
        uint256 lastIndex = tokens.length - 1;

        if (index != lastIndex) {
            uint256 lastTokenId = tokens[lastIndex];
            tokens[index] = lastTokenId;
            tokenIndex[lastTokenId] = index;
        }

        tokens.pop();
        delete tokenIndex[tokenId];
    }

    function onERC721Received(
        address,
        address,
        uint256,
        bytes calldata
    ) external pure override returns (bytes4) {
        return IERC721Receiver.onERC721Received.selector;
    }
}
